// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! One headless Chrome session over `WebDriver`, with the explicit waits and
//! the console check every journey uses.
//!
//! Each session runs through a chromedriver of its own, started on a port
//! the system picks and stopped with the session, so no journey shares a
//! driver's listen queue or its lifetime with another run. Only when
//! [`WEBDRIVER_ENV`] names an endpoint does a session use that driver
//! instead.
//!
//! The session asks chromedriver for the browser log (`goog:loggingPrefs`),
//! and [`Browser::console_clean`] drains it and fails on any entry at the
//! `SEVERE` level: an error a script logged, an uncaught error or panic, a
//! refused Content-Security-Policy, or a resource the page could not load.
//! Every wait polls the page for an element or a state until
//! [`WAIT`] runs out, never a fixed sleep.
//!
//! A session keeps the trail of the commands it sent last and the step the
//! journey named last ([`Browser::step`]), and [`with_browser`] puts both
//! into the error of a journey that fails, so the failure names its step.
//! When [`DRIVER_LOGS_ENV`] names a directory, each session's chromedriver
//! writes its log there, and the log of a journey that passes is deleted.

use std::collections::VecDeque;
use std::error::Error;
use std::fmt;
use std::panic::{AssertUnwindSafe, Location};
use std::path::{Path, PathBuf};
use std::pin::Pin;
use std::process::Stdio;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Mutex, PoisonError};
use std::task::{Context, Poll};
use std::time::Duration;

use serde_json::json;
use thirtyfour::LoggingPrefsLogLevel;
use thirtyfour::prelude::*;
use tokio::io::{AsyncBufReadExt, BufReader, Lines};
use tokio::process::{Child, ChildStdout, Command};

/// The environment variable naming a running `WebDriver` endpoint to use
/// instead of a chromedriver of the session's own.
const WEBDRIVER_ENV: &str = "FERROUI_WEBDRIVER";

/// The environment variable naming the chromedriver binary, when it is not
/// the one in [`installed`], or else [`CHROMEDRIVER`] on `PATH`.
const CHROMEDRIVER_ENV: &str = "FERROUI_CHROMEDRIVER";

/// The environment variable naming the directory each session's
/// chromedriver writes its log into, at every level, as one file per
/// session named after its test.
const DRIVER_LOGS_ENV: &str = "FERROUI_DRIVER_LOGS";

/// How many commands a failure names, the newest last.
const TRAIL: usize = 8;

/// The chromedriver binary looked up on `PATH`.
const CHROMEDRIVER: &str = "chromedriver";

/// What chromedriver prints once it listens, before the port it chose.
const LISTENING: &str = "ChromeDriver was started successfully on port ";

/// What chromedriver prints before it exits when the port it took on one
/// address family is already taken on the other.
const PORT_TAKEN: &str = " port not available. Exiting";

/// How many chromedrivers a session starts, at most, while each in turn
/// finds its port taken on the other address family.
const DRIVER_ATTEMPTS: u32 = 3;

/// The environment variable naming the Chrome binary, when it is not the one
/// in [`installed`], or else the one chromedriver finds itself.
const CHROME_ENV: &str = "FERROUI_CHROME";

/// Where `scripts/release/journey-tools.sh` unpacks chromedriver and Chrome
/// for this platform, under the workspace's `target/journey-tools`: the
/// Chrome for Testing platform name, and the Chrome binary inside its
/// directory.
#[cfg(all(target_os = "linux", target_arch = "x86_64"))]
const INSTALLED: Option<(&str, &str)> = Some(("linux64", "chrome"));
#[cfg(all(target_os = "macos", target_arch = "aarch64"))]
const INSTALLED: Option<(&str, &str)> = Some((
    "mac-arm64",
    "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
));
#[cfg(not(any(
    all(target_os = "linux", target_arch = "x86_64"),
    all(target_os = "macos", target_arch = "aarch64")
)))]
const INSTALLED: Option<(&str, &str)> = None;

/// The chromedriver and the Chrome binary `scripts/release/journey-tools.sh`
/// installed for this platform, each when it is there.
fn installed() -> (Option<PathBuf>, Option<PathBuf>) {
    let Some((platform, chrome)) = INSTALLED else {
        return (None, None);
    };
    let tools = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../target/journey-tools");
    let driver = tools.join(format!("chromedriver-{platform}/chromedriver"));
    let chrome = tools.join(format!("chrome-{platform}")).join(chrome);
    (
        driver.is_file().then_some(driver),
        chrome.is_file().then_some(chrome),
    )
}

/// How long a wait polls before it fails.
pub(crate) const WAIT: Duration = Duration::from_secs(20);

/// How often a wait polls.
const POLL: Duration = Duration::from_millis(100);

/// The log level chromedriver reports a console error, an uncaught error and
/// a failed load at.
const SEVERE: &str = "SEVERE";

/// A chromedriver one session runs through, in a process group of its own
/// that is killed when it is dropped, so the Chrome it launched goes with it
/// even when a journey panics.
#[derive(Debug)]
struct Chromedriver {
    /// The chromedriver process.
    child: Child,
    /// Its standard output, held open so a later line never meets a closed
    /// pipe.
    _stdout: Lines<BufReader<ChildStdout>>,
}

/// Why one chromedriver did not come to listen.
#[derive(Debug)]
enum DriverStart {
    /// It took a port on IPv4 that another process held on IPv6, or the
    /// reverse, and exited: a race with the rest of the machine, which a
    /// new chromedriver on a new port does not meet again.
    PortTaken(String),
    /// Anything else, which a new chromedriver would meet again.
    Failed(Box<dyn Error>),
}

impl Chromedriver {
    /// Starts a chromedriver on a port the system picks, waits until it
    /// says it listens, and returns it with its endpoint.
    ///
    /// Asked for port 0, chromedriver takes a free port on IPv4 and then
    /// needs the same port free on IPv6, and exits when another process
    /// holds it there. Only that exit starts a new chromedriver, at most
    /// [`DRIVER_ATTEMPTS`] in all, and each one says why on standard error.
    async fn start(log: Option<&Path>) -> Result<(Self, String), Box<dyn Error>> {
        let mut attempt = 1;
        loop {
            match Self::start_once(log).await {
                Ok(started) => return Ok(started),
                Err(DriverStart::PortTaken(line)) if attempt < DRIVER_ATTEMPTS => {
                    note_port_taken(attempt, &line);
                    attempt += 1;
                }
                Err(DriverStart::PortTaken(line)) => {
                    return Err(format!(
                        "chromedriver found its port taken {DRIVER_ATTEMPTS} times, last: {line}"
                    )
                    .into());
                }
                Err(DriverStart::Failed(error)) => return Err(error),
            }
        }
    }

    /// Starts one chromedriver on a port the system picks and waits until it
    /// says it listens, appending its log to `log` when one is named.
    async fn start_once(log: Option<&Path>) -> Result<(Self, String), DriverStart> {
        let binary = std::env::var_os(CHROMEDRIVER_ENV)
            .map(PathBuf::from)
            .or_else(|| installed().0)
            .unwrap_or_else(|| PathBuf::from(CHROMEDRIVER));
        let mut command = Command::new(&binary);
        #[cfg(unix)]
        command.process_group(0);
        if let Some(log) = log {
            command.arg(format!("--log-path={}", log.display())).args([
                "--log-level=ALL",
                "--append-log",
                "--readable-timestamp",
            ]);
        }
        let mut child = command
            .arg("--port=0")
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::inherit())
            .kill_on_drop(true)
            .spawn()
            .map_err(|error| {
                DriverStart::Failed(format!(
                    "{} does not start (run scripts/release/journey-tools.sh target/journey-tools, or name chromedriver in {CHROMEDRIVER_ENV}): {error}",
                    binary.display()
                ).into())
            })?;
        let stdout = child
            .stdout
            .take()
            .ok_or_else(|| DriverStart::Failed("chromedriver's standard output".into()))?;
        let mut lines = BufReader::new(stdout).lines();
        let port = tokio::time::timeout(WAIT, async {
            while let Some(line) = lines
                .next_line()
                .await
                .map_err(|error| DriverStart::Failed(error.into()))?
            {
                if let Some(port) = line.strip_prefix(LISTENING) {
                    return port
                        .trim_end_matches('.')
                        .parse::<u16>()
                        .map_err(|error| DriverStart::Failed(error.into()));
                }
                if line.contains(PORT_TAKEN) {
                    return Err(DriverStart::PortTaken(line));
                }
            }
            Err(DriverStart::Failed(
                "chromedriver exited before it listened".into(),
            ))
        })
        .await
        .map_err(|_elapsed| {
            DriverStart::Failed(format!("chromedriver never listened within {WAIT:?}").into())
        })??;
        let chromedriver = Self {
            child,
            _stdout: lines,
        };
        Ok((chromedriver, format!("http://127.0.0.1:{port}")))
    }
}

/// Says on standard error that chromedriver attempt `attempt` found its port
/// taken, with the line it printed, so a retried start is never silent.
#[expect(
    clippy::print_stderr,
    reason = "a retried chromedriver start is reported where nextest shows a test's output"
)]
fn note_port_taken(attempt: u32, line: &str) {
    eprintln!(
        "chromedriver attempt {attempt} of {DRIVER_ATTEMPTS} found its port taken ({line}); starting another"
    );
}

impl Drop for Chromedriver {
    /// Kills the chromedriver's process group: the driver, and every Chrome
    /// process it started.
    fn drop(&mut self) {
        #[cfg(unix)]
        if let Some(group) = self
            .child
            .id()
            .and_then(|id| i32::try_from(id).ok())
            .and_then(rustix::process::Pid::from_raw)
        {
            // NOTE: no specification governs this: our own design; a group
            // that has already exited (ESRCH) leaves nothing to stop.
            let _stopped: rustix::io::Result<()> =
                rustix::process::kill_process_group(group, rustix::process::Signal::KILL);
        }
    }
}

/// The file the chromedriver of a session started now logs to, under the
/// directory [`DRIVER_LOGS_ENV`] names, or `None` when it names none.
///
/// The file is named after the test, which nextest runs on a thread of
/// that name, with the process id and a count, since one test may open
/// more than one session.
fn driver_log() -> Result<Option<PathBuf>, Box<dyn Error>> {
    static SESSIONS: AtomicU32 = AtomicU32::new(0);
    let Some(directory) = std::env::var_os(DRIVER_LOGS_ENV) else {
        return Ok(None);
    };
    let directory = PathBuf::from(directory);
    std::fs::create_dir_all(&directory)
        .map_err(|error| format!("{} is no directory: {error}", directory.display()))?;
    let test: String = std::thread::current()
        .name()
        .unwrap_or("journey")
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' {
                c
            } else {
                '-'
            }
        })
        .collect();
    let session = SESSIONS.fetch_add(1, Ordering::Relaxed);
    Ok(Some(directory.join(format!(
        "{test}.{}.{session}.log",
        std::process::id()
    ))))
}

/// What a session did last: the step the journey named last and the
/// commands it sent since, the newest last, each with how many times in a
/// row it was sent.
#[derive(Debug, Default)]
struct Trail {
    /// The step [`Browser::step`] named last.
    step: Option<String>,
    /// The last [`TRAIL`] commands.
    commands: VecDeque<(String, u32)>,
}

impl Trail {
    /// Names the step the journey takes next and starts its commands afresh.
    fn name(&mut self, step: &str) {
        self.step = Some(step.to_owned());
        self.commands.clear();
    }

    /// Adds `command`, counting it again when it is the one sent last, as a
    /// wait's polls are, and keeps the last [`TRAIL`].
    fn push(&mut self, command: String) {
        if let Some((last, times)) = self.commands.back_mut()
            && *last == command
        {
            *times = times.saturating_add(1);
            return;
        }
        if self.commands.len() == TRAIL {
            self.commands.pop_front();
        }
        self.commands.push_back((command, 1));
    }

    /// The failure of `error` in this trail's step, with its commands and
    /// the chromedriver `log`.
    fn failure(&self, error: Box<dyn Error>, log: Option<PathBuf>) -> Failure {
        Failure {
            error,
            step: self.step.clone(),
            commands: self
                .commands
                .iter()
                .map(|(command, times)| match times {
                    1 => command.clone(),
                    _ => format!("{command} ({times} times)"),
                })
                .collect(),
            log,
        }
    }
}

/// A journey that failed: its error, the step it failed in and the
/// commands it sent last.
pub(crate) struct Failure {
    /// The error the journey returned.
    error: Box<dyn Error>,
    /// The step the journey named last, if it named one.
    step: Option<String>,
    /// The commands it sent last, the newest last.
    commands: Vec<String>,
    /// Where its chromedriver logged, if it logged.
    log: Option<PathBuf>,
}

impl fmt::Display for Failure {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let step = self
            .step
            .as_deref()
            .unwrap_or("the journey's first, unnamed");
        match self.commands.last() {
            Some(command) => write!(f, "the journey failed in step {step}, at {command}"),
            None => write!(
                f,
                "the journey failed in step {step}, before its first command"
            ),
        }
    }
}

impl fmt::Debug for Failure {
    /// Writes the step, the error and the trail, as a test that returns the
    /// failure prints it.
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        writeln!(f, "{self}: {}", self.error)?;
        writeln!(f, "its last commands, the newest last:")?;
        for command in &self.commands {
            writeln!(f, "  {command}")?;
        }
        match &self.log {
            Some(log) => write!(f, "chromedriver's log: {}", log.display()),
            None => write!(
                f,
                "chromedriver kept no log (set {DRIVER_LOGS_ENV} to keep one)"
            ),
        }
    }
}

impl Error for Failure {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        Some(self.error.as_ref())
    }
}

/// A key [`Browser::press_and_load`] sends over the DevTools protocol, as
/// `Input.dispatchKeyEvent` names it.
#[derive(Debug, Clone)]
pub(crate) struct Keystroke {
    /// The key's value (UI Events `key`).
    key: String,
    /// The physical key (UI Events `code`).
    code: String,
    /// The Windows virtual key code Chrome derives `keyCode` from.
    key_code: u32,
    /// The text the key types, none with Control held.
    text: Option<String>,
    /// Whether Control is held.
    control: bool,
}

impl Keystroke {
    /// Enter, which types a carriage return.
    pub(crate) fn enter() -> Self {
        Self {
            key: String::from("Enter"),
            code: String::from("Enter"),
            key_code: 13,
            text: Some(String::from("\r")),
            control: false,
        }
    }

    /// The Latin letter `letter`, typed as itself.
    pub(crate) fn letter(letter: char) -> Self {
        let upper = letter.to_ascii_uppercase();
        Self {
            key: letter.to_string(),
            code: format!("Key{upper}"),
            key_code: u32::from(upper),
            text: Some(letter.to_string()),
            control: false,
        }
    }

    /// The same key with Control held, a chord that types no text.
    pub(crate) fn with_control(self) -> Self {
        Self {
            text: None,
            control: true,
            ..self
        }
    }
}

/// A browser session a journey drives.
#[derive(Debug)]
pub(crate) struct Browser {
    /// The `WebDriver` session.
    driver: WebDriver,
    /// The chromedriver of this session alone, unless [`WEBDRIVER_ENV`]
    /// named a running one.
    chromedriver: Option<Chromedriver>,
    /// Where that chromedriver logs, when [`DRIVER_LOGS_ENV`] names a
    /// directory.
    log: Option<PathBuf>,
    /// The step and the commands a failure names.
    trail: Mutex<Trail>,
}

impl Browser {
    /// Starts a headless Chrome session through a chromedriver of its own,
    /// or at the endpoint [`WEBDRIVER_ENV`] names.
    pub(crate) async fn open() -> Result<Self, Box<dyn Error>> {
        let mut capabilities = DesiredCapabilities::chrome();
        capabilities.set_headless()?;
        capabilities.set_no_sandbox()?;
        capabilities.set_disable_dev_shm_usage()?;
        capabilities.add_arg("--window-size=1280,1024")?;
        // NOTE: no specification governs this: our own design; software raster with one
        // colour profile and greyscale text draws a state's pixels the same twice (#434).
        for steady in [
            "--disable-gpu",
            "--disable-gpu-rasterization",
            "--disable-partial-raster",
            "--disable-lcd-text",
            "--force-color-profile=srgb",
            "--font-render-hinting=none",
        ] {
            capabilities.add_arg(steady)?;
        }
        capabilities.set_browser_log_level(LoggingPrefsLogLevel::Info)?;
        let chrome = std::env::var_os(CHROME_ENV)
            .map(PathBuf::from)
            .or_else(|| installed().1);
        if let Some(chrome) = chrome {
            let chrome = chrome
                .to_str()
                .ok_or_else(|| format!("{} is no UTF-8 path", chrome.display()))?;
            capabilities.set_binary(chrome)?;
        }
        let (chromedriver, endpoint, log) = match std::env::var(WEBDRIVER_ENV) {
            Ok(endpoint) => (None, endpoint, None),
            Err(_unset) => {
                let log = driver_log()?;
                let (chromedriver, endpoint) = Chromedriver::start(log.as_deref()).await?;
                (Some(chromedriver), endpoint, log)
            }
        };
        let driver = WebDriver::new(endpoint.as_str(), capabilities)
            .await
            .map_err(|error| {
                let kept = log.as_ref().map_or_else(
                    || format!("set {DRIVER_LOGS_ENV} to keep chromedriver's log"),
                    |log| format!("chromedriver's log: {}", log.display()),
                );
                format!("no WebDriver session at {endpoint}: {error} ({kept})")
            })?;
        Ok(Self {
            driver,
            chromedriver,
            log,
            trail: Mutex::new(Trail::default()),
        })
    }

    /// Names the step the journey takes next, which a failure names until
    /// the journey names another.
    pub(crate) fn step(&self, name: &str) {
        let mut trail = self.trail.lock().unwrap_or_else(PoisonError::into_inner);
        trail.name(name);
    }

    /// Adds `command` to the trail a failure names.
    fn record(&self, command: String) {
        let mut trail = self.trail.lock().unwrap_or_else(PoisonError::into_inner);
        trail.push(command);
    }

    /// Wraps `error`, which the journey returned, in the step it failed in
    /// and the commands it sent last.
    fn failure(&self, error: Box<dyn Error>) -> Failure {
        let trail = self.trail.lock().unwrap_or_else(PoisonError::into_inner);
        trail.failure(error, self.log.clone())
    }

    /// Ends the session, closes the browser and stops the session's own
    /// chromedriver.
    pub(crate) async fn quit(self) -> Result<(), Box<dyn Error>> {
        let quit = self.driver.quit().await;
        drop(self.chromedriver);
        quit?;
        Ok(())
    }

    /// The `WebDriver` session, recorded in the trail as a command sent
    /// from the line that asks for it.
    #[track_caller]
    pub(crate) fn driver(&self) -> &WebDriver {
        self.record(format!("a command from {}", Location::caller()));
        &self.driver
    }

    /// Loads `url` and waits for the document to load.
    pub(crate) async fn goto(&self, url: &str) -> Result<(), Box<dyn Error>> {
        self.record(format!("goto {url}"));
        self.driver.goto(url).await?;
        Ok(())
    }

    /// Makes every request the page sends wait `latency` milliseconds, with
    /// nothing from the cache, so the modules arrive after the page has
    /// drawn, as on a loaded machine (#638).
    pub(crate) async fn late(&self, latency: u32) -> Result<(), Box<dyn Error>> {
        self.record(format!("every request {latency} ms late"));
        let cdp = self.driver.cdp();
        cdp.send_raw("Network.enable", json!({})).await?;
        cdp.send_raw("Network.setCacheDisabled", json!({ "cacheDisabled": true }))
            .await?;
        cdp.send_raw(
            "Network.emulateNetworkConditions",
            json!({
                "offline": false,
                "latency": latency,
                "downloadThroughput": -1,
                "uploadThroughput": -1
            }),
        )
        .await?;
        Ok(())
    }

    /// Waits until the loader has marked every element that asks for a
    /// module `data-fui-ready`, and fails naming the jobs left when the
    /// modules do not all enhance (#638).
    pub(crate) async fn ready(&self) -> Result<(), Box<dyn Error>> {
        self.record(String::from("wait for every module to enhance"));
        let left: Vec<String> = self
            .driver
            .execute_async(
                r#"const done = arguments[arguments.length - 1];
                const waiting = () => [...document.querySelectorAll("[data-fui]:not([data-fui-ready])")];
                (async () => {
                  for (let n = 0; n < 600 && waiting().length; n++) await new Promise((r) => requestAnimationFrame(r));
                  done(waiting().map((e) => e.dataset.fui));
                })();"#,
                Vec::new(),
            )
            .await?
            .convert()?;
        if left.is_empty() {
            Ok(())
        } else {
            Err(format!("not enhanced: {left:?}").into())
        }
    }

    /// Drains the browser log and returns every `SEVERE` entry it held since
    /// the last call, each as its level and message.
    pub(crate) async fn console_errors(&self) -> Result<Vec<String>, Box<dyn Error>> {
        self.record(String::from("read the browser log"));
        let entries = self.driver.browser_log().await?;
        Ok(entries
            .iter()
            .filter(|entry| entry.level == SEVERE)
            .map(|entry| format!("{} {}", entry.level, entry.message))
            .collect())
    }

    /// Fails on any `SEVERE` entry the browser logged since the last call,
    /// naming `step` and every entry.
    pub(crate) async fn console_clean(&self, step: &str) -> Result<(), Box<dyn Error>> {
        let errors = self.console_errors().await?;
        if errors.is_empty() {
            return Ok(());
        }
        Err(format!(
            "the browser logged {} console error(s) during {step}:\n{}",
            errors.len(),
            errors.join("\n")
        )
        .into())
    }

    /// Hides the scrollbars for the rest of the session, called before its
    /// first page loads.
    ///
    /// A page laid out with its scrollbars showing is 15 pixels narrower,
    /// wraps its text at that width and can keep it once they are hidden,
    /// and a scrollbar's thumb sits wherever the last scroll left it, so a
    /// capture lays out and draws every page at the window's own width,
    /// whichever pages the session loaded before it (#472). No
    /// specification governs this: our own design.
    pub(crate) async fn hide_scrollbars(&self) -> Result<(), Box<dyn Error>> {
        self.record(String::from("hide the scrollbars"));
        self.driver
            .cdp()
            .send_raw("Emulation.setScrollbarsHidden", json!({ "hidden": true }))
            .await?;
        Ok(())
    }

    /// Waits until the page's loader has run and every module the page
    /// asked for has enhanced its element ([`Self::ready`]). The loader
    /// writes its mark (`ferrohealth_ui::script::MARK`) before any module
    /// has arrived, so the mark alone let a journey send an event no
    /// listener heard yet (#642).
    pub(crate) async fn hydrated(&self) -> Result<(), Box<dyn Error>> {
        self.element(By::Css(format!("html[{}]", ferrohealth_ui::script::MARK)))
            .await?;
        self.ready().await
    }

    /// Waits until the page's layout holds still: its fonts loaded
    /// (CSS Font Loading, `document.fonts.ready`) and its height the same
    /// in two reads one frame apart, so a capture never measures a page
    /// still settling.
    pub(crate) async fn settled(&self) -> Result<(), Box<dyn Error>> {
        self.record(String::from("wait for the layout to hold still"));
        self.driver
            .execute_async(
                "const done = arguments[arguments.length - 1]; document.fonts.ready.then(() => done(true));",
                vec![],
            )
            .await?;
        let height = async || -> Result<f64, Box<dyn Error>> {
            self.driver
                .execute_async(
                    "const done = arguments[arguments.length - 1]; requestAnimationFrame(() => requestAnimationFrame(() => done(document.documentElement.scrollHeight)));",
                    vec![],
                )
                .await?
                .convert()
                .map_err(Into::into)
        };
        let mut last = height().await?;
        until("the page's height holds over two frames", async || {
            let now = height().await?;
            let held = (now - last).abs() < 0.5;
            last = now;
            Ok(held)
        })
        .await
    }

    /// Waits for the element `by` names, and returns it.
    ///
    /// A wait that runs out names the page the browser is at and its text.
    pub(crate) async fn element(&self, by: By) -> Result<WebElement, Box<dyn Error>> {
        self.record(format!("wait for the element {by}"));
        let found = self.driver.query(by.clone()).wait(WAIT, POLL).first().await;
        match found {
            Ok(element) => Ok(element),
            Err(error) => Err(format!(
                "no element {by} at {}: {error}\nthe page reads:\n{}",
                self.driver.current_url().await?,
                self.driver.find(By::Tag("body")).await?.text().await?
            )
            .into()),
        }
    }

    /// Waits for an element of `tag` whose text holds `text`, and returns it.
    ///
    /// `text` must hold no apostrophe, since it is quoted in an `XPath`.
    pub(crate) async fn text(&self, tag: &str, text: &str) -> Result<WebElement, Box<dyn Error>> {
        self.element(By::XPath(format!("//{tag}[contains(., '{text}')]")))
            .await
    }

    /// Waits for the link whose text is `text`, and follows it.
    pub(crate) async fn follow(&self, text: &str) -> Result<(), Box<dyn Error>> {
        let link = self.element(By::LinkText(text)).await?;
        self.record(format!("follow the link {text}"));
        link.click().await?;
        Ok(())
    }

    /// The id of the loader of the document the browser shows, which each
    /// new document has its own of (Chrome DevTools Protocol,
    /// `Page.getFrameTree`, `Frame.loaderId`).
    pub(crate) async fn loader(&self) -> Result<String, Box<dyn Error>> {
        self.record(String::from("read the document's loader id"));
        let tree = self
            .driver
            .cdp()
            .send_raw("Page.getFrameTree", json!({}))
            .await?;
        tree.pointer("/frameTree/frame/loaderId")
            .and_then(serde_json::Value::as_str)
            .map(str::to_owned)
            .ok_or_else(|| format!("the frame tree names no loader: {tree}").into())
    }

    /// Clicks `control`, which loads a new document (a form that posts, a
    /// link), and waits until that document has replaced the one `control`
    /// is in and has loaded.
    ///
    /// A posted form often comes back at the same address, so the address
    /// cannot tell the two documents apart, and a read made too soon meets
    /// the old document, or the new one half parsed. The loader id tells
    /// them apart: the browser gives the new document its own when it
    /// replaces the old one. An element held from before the click belongs
    /// to the old document, so the journey finds afresh what it reads after.
    pub(crate) async fn click_and_load(&self, control: &WebElement) -> Result<(), Box<dyn Error>> {
        let old = self.loader().await?;
        self.record(String::from("click a control that loads a new document"));
        control.click().await?;
        self.replaced(&old).await
    }

    /// Presses `stroke` on whatever holds the focus, where the page answers
    /// it by loading a new document (a link or a form control that Enter
    /// follows, a key a module binds to a control), and waits until that
    /// document has replaced the old one and has loaded.
    ///
    /// The key goes to the browser as `Input.dispatchKeyEvent` (Chrome
    /// DevTools Protocol), because chromedriver runs a `WebDriver` command
    /// again when it sees a navigation start while the command runs
    /// (`ExecuteWindowCommand` in chromedriver's `window_commands.cc`). A key
    /// action names no element that could go stale, so the replay presses
    /// the key a second or third time on each new document, on whatever the
    /// page has focused by then, and a key bound to a control presses that
    /// control again (FerroUI #703, #649).
    pub(crate) async fn press_and_load(&self, stroke: &Keystroke) -> Result<(), Box<dyn Error>> {
        let old = self.loader().await?;
        self.record(format!("press {}, which loads a new document", stroke.key));
        let key = json!({
            "key": stroke.key,
            "code": stroke.code,
            "windowsVirtualKeyCode": stroke.key_code,
            "modifiers": if stroke.control { 2 } else { 0 },
        });
        let mut down = key.clone();
        down["type"] = json!("keyDown");
        if let Some(text) = &stroke.text {
            down["text"] = json!(text);
            down["unmodifiedText"] = json!(text);
        }
        let mut up = key;
        up["type"] = json!("keyUp");
        let cdp = self.driver.cdp();
        cdp.send_raw("Input.dispatchKeyEvent", down).await?;
        cdp.send_raw("Input.dispatchKeyEvent", up).await?;
        self.replaced(&old).await
    }

    /// Waits until a document other than the one whose loader is `old` is
    /// shown and has loaded.
    async fn replaced(&self, old: &str) -> Result<(), Box<dyn Error>> {
        until("a new document replaces the old", async || {
            Ok(self.loader().await? != old)
        })
        .await?;
        until("the new document has loaded", async || {
            let state = self
                .driver
                .execute("return document.readyState;", vec![])
                .await?;
            Ok(state.json().as_str() == Some("complete"))
        })
        .await
    }

    /// Clicks `control`, a link or a form whose answer is the next page,
    /// waits until that page has replaced the one `control` is in, and then
    /// until `done` holds.
    pub(crate) async fn click_through<F>(
        &self,
        control: &WebElement,
        what: &str,
        done: F,
    ) -> Result<(), Box<dyn Error>>
    where
        F: AsyncFnMut() -> Result<bool, Box<dyn Error>>,
    {
        self.click_and_load(control).await?;
        until(what, done).await
    }

    /// Whether the editor around the text area `area` has been enhanced: its
    /// stack drops `is-static` once its module runs. The text area takes
    /// keys from the first paint, so its `readonly` tells nothing (#356).
    pub(crate) async fn editor_live(&self, area: &WebElement) -> Result<bool, Box<dyn Error>> {
        self.record(String::from("read whether the editor is enhanced"));
        let live = self
            .driver
            .execute(
                "return !arguments[0].closest('.fui-editor-stack').classList.contains('is-static');",
                vec![area.to_json()?],
            )
            .await?;
        Ok(live.convert()?)
    }

    /// Waits until the browser is at `url`.
    pub(crate) async fn at(&self, url: &str) -> Result<(), Box<dyn Error>> {
        self.record(format!("wait until the browser is at {url}"));
        let arrived = until(&format!("the browser is at {url}"), async || {
            Ok(self.driver.current_url().await?.as_str() == url)
        })
        .await;
        match arrived {
            Ok(()) => Ok(()),
            Err(error) => {
                let entries = self.driver.browser_log().await?;
                Err(format!(
                    "{error}; it is at {}, and logged {entries:?}",
                    self.driver.current_url().await?
                )
                .into())
            }
        }
    }
}

/// Whether `error` is the browser saying an element it was asked about has
/// left the page: the router drew that part of the page again.
fn stale(error: &(dyn Error + 'static)) -> bool {
    error.downcast_ref::<WebDriverError>().is_some_and(|error| {
        matches!(
            error.as_inner(),
            thirtyfour::error::WebDriverErrorInner::StaleElementReference(_)
        )
    })
}

/// Polls `check` every [`POLL`] until it holds, and fails naming `what` when
/// [`WAIT`] runs out first.
///
/// A check that read an element the router has since drawn again holds not
/// yet, and runs again at the next poll; any other error fails at once.
pub(crate) async fn until<F>(what: &str, mut check: F) -> Result<(), Box<dyn Error>>
where
    F: AsyncFnMut() -> Result<bool, Box<dyn Error>>,
{
    let mut polls = 0_u32;
    let mut interval = tokio::time::interval(POLL);
    loop {
        interval.tick().await;
        match check().await {
            Ok(true) => return Ok(()),
            Ok(false) => {}
            Err(error) if stale(error.as_ref()) => {}
            Err(error) => return Err(error),
        }
        polls = polls.saturating_add(1);
        if POLL.saturating_mul(polls) >= WAIT {
            return Err(format!("waited {WAIT:?} and it never held that {what}").into());
        }
    }
}

/// A journey's future, polled so that an assertion it fails comes back as
/// the panic's payload, which [`with_browser`] names the step of, in place
/// of unwinding past the session.
struct Caught<F>(Pin<Box<F>>);

impl<F: Future> Future for Caught<F> {
    type Output = std::thread::Result<F::Output>;

    fn poll(mut self: Pin<&mut Self>, context: &mut Context<'_>) -> Poll<Self::Output> {
        match std::panic::catch_unwind(AssertUnwindSafe(|| self.0.as_mut().poll(context))) {
            Ok(Poll::Pending) => Poll::Pending,
            Ok(Poll::Ready(output)) => Poll::Ready(Ok(output)),
            Err(payload) => Poll::Ready(Err(payload)),
        }
    }
}

/// The message a panic carried, as `panic!` and the assertions write it.
fn panicked(payload: &(dyn std::any::Any + Send)) -> String {
    payload
        .downcast_ref::<&str>()
        .map(|text| (*text).to_owned())
        .or_else(|| payload.downcast_ref::<String>().cloned())
        .map_or_else(
            || String::from("an assertion failed"),
            |text| format!("an assertion failed: {text}"),
        )
}

/// Runs `journey` in a fresh browser, closes the browser whatever the
/// journey did, and fails on a console error the browser logged last.
///
/// A journey that fails, by an error or a failed assertion, returns a
/// [`Failure`] naming its step and its last commands; one that passes
/// deletes its chromedriver's log.
pub(crate) async fn with_browser<F>(journey: F) -> Result<(), Box<dyn Error>>
where
    F: AsyncFnOnce(&Browser) -> Result<(), Box<dyn Error>>,
{
    let browser = Browser::open().await?;
    let outcome = match Caught(Box::pin(journey(&browser))).await {
        Ok(Ok(())) => {
            browser.step("the end of the journey");
            browser.console_clean("the end of the journey").await
        }
        Ok(Err(error)) => Err(error),
        Err(payload) => Err(panicked(payload.as_ref()).into()),
    };
    let outcome = outcome.map_err(|error| browser.failure(error));
    let log = browser.log.clone();
    let quit = browser.quit().await;
    outcome?;
    quit?;
    if let Some(log) = log {
        std::fs::remove_file(&log)
            .map_err(|error| format!("{} is not deleted: {error}", log.display()))?;
    }
    Ok(())
}

/// The test group `.config/nextest.toml` caps at four threads, since more
/// browsers at once starve each other's renderers (#642).
const BROWSER_GROUP: &str = "test-group = 'browser'";

// Every journey lives in this binary, so the browser group holds the whole
// binary: a group that names modules one by one misses each new one, and
// those then start a browser per CPU (#642).
#[test]
fn every_test_of_this_binary_runs_in_the_capped_browser_group() -> Result<(), Box<dyn Error>> {
    let config = std::fs::read_to_string(
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../.config/nextest.toml"),
    )?;
    let lines: Vec<&str> = config.lines().collect();
    let at = lines
        .iter()
        .position(|line| line.trim() == BROWSER_GROUP)
        .ok_or("an override puts tests in the browser group")?;
    let filter = at
        .checked_sub(1)
        .and_then(|before| lines.get(before))
        .ok_or("the browser override has a filter")?;
    assert_eq!(
        "filter = 'package(ferrohealth-ui-gallery) & binary(it)'",
        filter.trim(),
        "the browser group holds every test of the gallery's test binary"
    );
    assert!(
        config.contains("browser = { max-threads = 4 }"),
        "the browser group runs four at once"
    );
    Ok(())
}

// A failed assertion inside a journey comes back as its message, so the
// failure that wraps it names its step.
#[tokio::test]
async fn a_failed_assertion_comes_back_with_its_message() {
    let caught = Caught(Box::pin(async {
        assert_eq!(1, 2, "the dock saves");
    }))
    .await;
    let payload = caught.expect_err("the assertion panics");
    let said = panicked(payload.as_ref());
    assert!(
        said.starts_with("an assertion failed: assertion `left == right` failed: the dock saves"),
        "{said}"
    );
}

// A failure names the step the journey named last and its commands since,
// the newest last, each run of one command counted once.
#[test]
fn a_failure_names_its_step_and_its_last_commands() {
    let mut trail = Trail::default();
    trail.push(String::from("goto /before"));
    trail.name("Ctrl S saves");
    for _ in 0..3 {
        trail.push(String::from("a command from keys.rs:1:1"));
    }
    for n in 0..TRAIL {
        trail.push(format!("wait for the element #{n}"));
    }
    let failure = trail.failure("loader has changed".into(), None);
    assert_eq!(
        format!(
            "the journey failed in step Ctrl S saves, at wait for the element #{}",
            TRAIL - 1
        ),
        failure.to_string()
    );
    assert_eq!(
        TRAIL,
        failure.commands.len(),
        "only the last commands are kept"
    );
    assert!(
        !failure
            .commands
            .iter()
            .any(|command| command.contains("/before")),
        "a step starts its commands afresh"
    );
    assert!(
        format!("{failure:?}").contains(": loader has changed\n"),
        "the failure prints its error: {failure:?}"
    );
    let mut polls = Trail::default();
    polls.push(String::from("a command from keys.rs:1:1"));
    polls.push(String::from("a command from keys.rs:1:1"));
    assert_eq!(
        vec![String::from("a command from keys.rs:1:1 (2 times)")],
        polls.failure("x".into(), None).commands,
        "a wait's polls are counted"
    );
}

// A journey waits on `hydrated` before it sends an event, so it holds every
// module enhanced, even when each one arrives 400 ms late (#642).
#[tokio::test(flavor = "multi_thread")]
async fn hydrated_holds_every_module_enhanced_when_the_modules_arrive_late()
-> Result<(), Box<dyn Error>> {
    if !crate::journeys_enabled() {
        return Ok(());
    }
    let gallery = crate::stack::Gallery::start().await?;
    with_browser(async |browser| {
        browser.late(400).await?;
        browser.goto(&gallery.url("/ferrobridge/forms")).await?;
        browser.hydrated().await?;
        let waiting: u64 = browser
            .driver()
            .execute(
                "return document.querySelectorAll('[data-fui]:not([data-fui-ready])').length;",
                Vec::new(),
            )
            .await?
            .convert()?;
        assert_eq!(
            0, waiting,
            "every element that asked for a module is enhanced"
        );
        Ok(())
    })
    .await
}
