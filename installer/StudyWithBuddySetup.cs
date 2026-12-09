using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

namespace StudyWithBuddySetup
{
    public class SetupForm : Form
    {
        private TextBox txtProjectDir;
        private Button btnBrowse;
        private TextBox txtApiKey;
        private CheckBox chkDesktopShortcut;
        private CheckBox chkAutoLaunch;
        private CheckBox chkInstallBackend;
        private ProgressBar progressBar;
        private Label lblStatus;
        private Label lblRepoStatus;
        private RichTextBox rtbLog;
        private Button btnInstall;
        private Button btnLaunchOnly;

        private bool isBusy = false;
        private string resolvedNodeExe = "node.exe";
        private string resolvedNpmCmd = "npm.cmd";

        private const string REPO_ZIP_URL = "https://github.com/imdilkashji/StudyWithBuddy/archive/refs/heads/main.zip";
        private const string NODE_MSI_URL = "https://nodejs.org/dist/v22.14.0/node-v22.14.0-x64.msi";

        public SetupForm()
        {
            InitializeUI();
            DetectProjectDirectory();
        }

        private void InitializeUI()
        {
            this.Text = "StudyWithBuddy Pro — Windows Setup & Launcher";
            this.Size = new Size(780, 640);
            this.MinimumSize = new Size(720, 580);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(250, 247, 242); // #FAF7F2 Bright Stationery Cream
            this.Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);
            this.DoubleBuffered = true;

            try
            {
                this.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            }
            catch { }

            // Header Banner
            Panel headerPanel = new Panel();
            headerPanel.Dock = DockStyle.Top;
            headerPanel.Height = 82;
            headerPanel.BackColor = Color.White;
            headerPanel.Padding = new Padding(22, 14, 22, 10);

            Panel accentStripe = new Panel();
            accentStripe.Dock = DockStyle.Top;
            accentStripe.Height = 5;
            accentStripe.BackColor = Color.FromArgb(2, 132, 199); // #0284C7
            headerPanel.Controls.Add(accentStripe);

            Label lblTitle = new Label();
            lblTitle.Text = "StudyWithBuddy Pro — Setup & Launcher";
            lblTitle.Font = new Font("Segoe UI", 16f, FontStyle.Bold);
            lblTitle.ForeColor = Color.FromArgb(15, 23, 42);
            lblTitle.Location = new Point(22, 16);
            lblTitle.AutoSize = true;
            headerPanel.Controls.Add(lblTitle);

            Label lblSub = new Label();
            lblSub.Text = "Automated dependency installer (Node.js, npm packages, .env config & desktop launcher)";
            lblSub.Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);
            lblSub.ForeColor = Color.FromArgb(71, 85, 105);
            lblSub.Location = new Point(24, 48);
            lblSub.AutoSize = true;
            headerPanel.Controls.Add(lblSub);

            Label lblBadge = new Label();
            lblBadge.Text = "v2.0 PRO";
            lblBadge.Font = new Font("Segoe UI", 8.5f, FontStyle.Bold);
            lblBadge.ForeColor = Color.White;
            lblBadge.BackColor = Color.FromArgb(255, 51, 102); // #FF3366
            lblBadge.TextAlign = ContentAlignment.MiddleCenter;
            lblBadge.Size = new Size(76, 24);
            lblBadge.Location = new Point(660, 22);
            lblBadge.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            headerPanel.Controls.Add(lblBadge);

            this.Controls.Add(headerPanel);

            // Config Card Panel
            Panel cardPanel = new Panel();
            cardPanel.BackColor = Color.White;
            cardPanel.Location = new Point(22, 98);
            cardPanel.Size = new Size(720, 178);
            cardPanel.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            cardPanel.Paint += delegate(object s, PaintEventArgs e)
            {
                using (Pen p = new Pen(Color.FromArgb(226, 232, 240), 1))
                {
                    e.Graphics.DrawRectangle(p, 0, 0, cardPanel.Width - 1, cardPanel.Height - 1);
                }
            };

            // Project Directory Row
            Label lblDir = new Label();
            lblDir.Text = "Project Folder:";
            lblDir.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            lblDir.ForeColor = Color.FromArgb(15, 23, 42);
            lblDir.Location = new Point(16, 16);
            lblDir.AutoSize = true;
            cardPanel.Controls.Add(lblDir);

            txtProjectDir = new TextBox();
            txtProjectDir.Location = new Point(145, 13);
            txtProjectDir.Size = new Size(462, 26);
            txtProjectDir.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            txtProjectDir.Font = new Font("Segoe UI", 9.5f);
            txtProjectDir.TextChanged += delegate { RefreshRepoStatus(); };
            cardPanel.Controls.Add(txtProjectDir);

            btnBrowse = new Button();
            btnBrowse.Text = "Browse...";
            btnBrowse.Location = new Point(615, 12);
            btnBrowse.Size = new Size(88, 28);
            btnBrowse.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnBrowse.FlatStyle = FlatStyle.Flat;
            btnBrowse.BackColor = Color.FromArgb(241, 245, 249);
            btnBrowse.Click += delegate { BrowseFolder(); };
            cardPanel.Controls.Add(btnBrowse);

            lblRepoStatus = new Label();
            lblRepoStatus.Location = new Point(145, 42);
            lblRepoStatus.Size = new Size(555, 18);
            lblRepoStatus.Font = new Font("Segoe UI", 8.5f, FontStyle.Regular);
            lblRepoStatus.ForeColor = Color.FromArgb(5, 150, 105);
            cardPanel.Controls.Add(lblRepoStatus);

            // Gemini API Key Row
            Label lblKey = new Label();
            lblKey.Text = "Gemini API Key:";
            lblKey.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            lblKey.ForeColor = Color.FromArgb(15, 23, 42);
            lblKey.Location = new Point(16, 70);
            lblKey.AutoSize = true;
            cardPanel.Controls.Add(lblKey);

            txtApiKey = new TextBox();
            txtApiKey.Location = new Point(145, 67);
            txtApiKey.Size = new Size(558, 26);
            txtApiKey.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            txtApiKey.Font = new Font("Consolas", 9.5f);
            cardPanel.Controls.Add(txtApiKey);

            Label lblKeyHint = new Label();
            lblKeyHint.Text = "Optional during setup — you can also enter or change your Google Gemini API key inside the app after Login.";
            lblKeyHint.Location = new Point(145, 95);
            lblKeyHint.Size = new Size(558, 18);
            lblKeyHint.Font = new Font("Segoe UI", 8.2f, FontStyle.Italic);
            lblKeyHint.ForeColor = Color.FromArgb(100, 116, 139);
            cardPanel.Controls.Add(lblKeyHint);

            // Options checkboxes
            chkDesktopShortcut = new CheckBox();
            chkDesktopShortcut.Text = "Create Desktop Shortcut (StudyWithBuddy Pro)";
            chkDesktopShortcut.Checked = true;
            chkDesktopShortcut.Location = new Point(145, 120);
            chkDesktopShortcut.AutoSize = true;
            chkDesktopShortcut.ForeColor = Color.FromArgb(30, 41, 59);
            cardPanel.Controls.Add(chkDesktopShortcut);

            chkAutoLaunch = new CheckBox();
            chkAutoLaunch.Text = "Launch StudyWithBuddy automatically when finished";
            chkAutoLaunch.Checked = true;
            chkAutoLaunch.Location = new Point(145, 145);
            chkAutoLaunch.AutoSize = true;
            chkAutoLaunch.ForeColor = Color.FromArgb(30, 41, 59);
            cardPanel.Controls.Add(chkAutoLaunch);

            chkInstallBackend = new CheckBox();
            chkInstallBackend.Text = "Install Firebase Functions deps";
            chkInstallBackend.Checked = false;
            chkInstallBackend.Location = new Point(470, 120);
            chkInstallBackend.AutoSize = true;
            chkInstallBackend.ForeColor = Color.FromArgb(71, 85, 105);
            cardPanel.Controls.Add(chkInstallBackend);

            this.Controls.Add(cardPanel);

            // Progress + Status
            lblStatus = new Label();
            lblStatus.Text = "Ready to install dependencies and configure StudyWithBuddy Pro.";
            lblStatus.Location = new Point(22, 288);
            lblStatus.Size = new Size(720, 22);
            lblStatus.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            lblStatus.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            lblStatus.ForeColor = Color.FromArgb(15, 23, 42);
            this.Controls.Add(lblStatus);

            progressBar = new ProgressBar();
            progressBar.Location = new Point(22, 314);
            progressBar.Size = new Size(720, 18);
            progressBar.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            progressBar.Minimum = 0;
            progressBar.Maximum = 100;
            progressBar.Value = 0;
            this.Controls.Add(progressBar);

            // Log Console
            rtbLog = new RichTextBox();
            rtbLog.Location = new Point(22, 342);
            rtbLog.Size = new Size(720, 190);
            rtbLog.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
            rtbLog.ReadOnly = true;
            rtbLog.BackColor = Color.FromArgb(15, 23, 42);
            rtbLog.ForeColor = Color.FromArgb(226, 232, 240);
            rtbLog.Font = new Font("Consolas", 9f);
            rtbLog.BorderStyle = BorderStyle.FixedSingle;
            this.Controls.Add(rtbLog);

            // Bottom Action Buttons
            btnInstall = new Button();
            btnInstall.Text = "Install Dependencies & Launch";
            btnInstall.Location = new Point(22, 544);
            btnInstall.Size = new Size(350, 42);
            btnInstall.Anchor = AnchorStyles.Bottom | AnchorStyles.Left;
            btnInstall.BackColor = Color.FromArgb(2, 132, 199);
            btnInstall.ForeColor = Color.White;
            btnInstall.FlatStyle = FlatStyle.Flat;
            btnInstall.FlatAppearance.BorderSize = 0;
            btnInstall.Font = new Font("Segoe UI", 10.5f, FontStyle.Bold);
            btnInstall.Cursor = Cursors.Hand;
            btnInstall.Click += delegate { StartSetupThread(); };
            this.Controls.Add(btnInstall);

            btnLaunchOnly = new Button();
            btnLaunchOnly.Text = "Launch App Now";
            btnLaunchOnly.Location = new Point(386, 544);
            btnLaunchOnly.Size = new Size(356, 42);
            btnLaunchOnly.Anchor = AnchorStyles.Bottom | AnchorStyles.Right;
            btnLaunchOnly.BackColor = Color.FromArgb(16, 185, 129);
            btnLaunchOnly.ForeColor = Color.White;
            btnLaunchOnly.FlatStyle = FlatStyle.Flat;
            btnLaunchOnly.FlatAppearance.BorderSize = 0;
            btnLaunchOnly.Font = new Font("Segoe UI", 10.5f, FontStyle.Bold);
            btnLaunchOnly.Cursor = Cursors.Hand;
            btnLaunchOnly.Click += delegate { LaunchExistingThread(); };
            this.Controls.Add(btnLaunchOnly);
        }

        private void DetectProjectDirectory()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
            string cwd = Environment.CurrentDirectory.TrimEnd('\\');
            string parentDir = Directory.GetParent(exeDir) != null ? Directory.GetParent(exeDir).FullName : exeDir;

            string[] candidates = new string[] { exeDir, cwd, parentDir };
            string chosen = exeDir;
            foreach (string c in candidates)
            {
                if (File.Exists(Path.Combine(c, "frontend", "package.json")))
                {
                    chosen = c;
                    break;
                }
            }
            txtProjectDir.Text = chosen;
            RefreshRepoStatus();
        }

        private void RefreshRepoStatus()
        {
            string dir = txtProjectDir.Text.Trim();
            string pkg = Path.Combine(dir, "frontend", "package.json");
            string nm = Path.Combine(dir, "frontend", "node_modules");

            if (File.Exists(pkg))
            {
                bool hasModules = Directory.Exists(nm) && Directory.Exists(Path.Combine(nm, "expo"));
                if (hasModules)
                {
                    lblRepoStatus.Text = "Project files & node_modules detected. Ready to verify or launch immediately!";
                    lblRepoStatus.ForeColor = Color.FromArgb(5, 150, 105);
                }
                else
                {
                    lblRepoStatus.Text = "Project files detected. Click 'Install Dependencies & Launch' to set up everything.";
                    lblRepoStatus.ForeColor = Color.FromArgb(2, 132, 199);
                }
                btnLaunchOnly.Enabled = hasModules && !isBusy;
            }
            else
            {
                lblRepoStatus.Text = "Project files not found here — installer can auto-download StudyWithBuddy from GitHub.";
                lblRepoStatus.ForeColor = Color.FromArgb(217, 119, 6);
                btnLaunchOnly.Enabled = false;
            }
        }

        private void BrowseFolder()
        {
            using (FolderBrowserDialog fbd = new FolderBrowserDialog())
            {
                fbd.Description = "Select StudyWithBuddy Pro folder (or destination folder)";
                if (Directory.Exists(txtProjectDir.Text))
                {
                    fbd.SelectedPath = txtProjectDir.Text;
                }
                if (fbd.ShowDialog() == DialogResult.OK)
                {
                    txtProjectDir.Text = fbd.SelectedPath;
                }
            }
        }

        private void Log(string message)
        {
            if (this.IsDisposed) return;
            if (this.InvokeRequired)
            {
                this.BeginInvoke((MethodInvoker)delegate { Log(message); });
                return;
            }
            string ts = DateTime.Now.ToString("HH:mm:ss");
            rtbLog.AppendText("[" + ts + "] " + message + Environment.NewLine);
            rtbLog.SelectionStart = rtbLog.TextLength;
            rtbLog.ScrollToCaret();
        }

        private void SetProgress(int pct, string status)
        {
            if (this.IsDisposed) return;
            if (this.InvokeRequired)
            {
                this.BeginInvoke((MethodInvoker)delegate { SetProgress(pct, status); });
                return;
            }
            if (pct >= 0 && pct <= 100) progressBar.Value = pct;
            if (!string.IsNullOrEmpty(status)) lblStatus.Text = status;
        }

        private void SetBusy(bool busy)
        {
            if (this.IsDisposed) return;
            if (this.InvokeRequired)
            {
                this.BeginInvoke((MethodInvoker)delegate { SetBusy(busy); });
                return;
            }
            isBusy = busy;
            btnInstall.Enabled = !busy;
            btnBrowse.Enabled = !busy;
            txtProjectDir.Enabled = !busy;
            RefreshRepoStatus();
        }

        private void StartSetupThread()
        {
            if (isBusy) return;
            string rootDir = txtProjectDir.Text.Trim();
            string apiKey = txtApiKey.Text.Trim();
            bool createShortcut = chkDesktopShortcut.Checked;
            bool autoLaunch = chkAutoLaunch.Checked;
            bool installBackend = chkInstallBackend.Checked;

            rtbLog.Clear();
            SetBusy(true);

            Thread t = new Thread(delegate()
            {
                try
                {
                    RunFullSetup(rootDir, apiKey, createShortcut, autoLaunch, installBackend);
                }
                catch (Exception ex)
                {
                    Log("ERROR: " + ex.Message);
                    SetProgress(0, "Setup encountered an error. Check logs above.");
                    MessageBox.Show("Setup failed:\n\n" + ex.Message, "StudyWithBuddy Setup", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
                finally
                {
                    SetBusy(false);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        private void LaunchExistingThread()
        {
            if (isBusy) return;
            string rootDir = txtProjectDir.Text.Trim();
            SetBusy(true);
            Thread t = new Thread(delegate()
            {
                try
                {
                    RefreshProcessPath();
                    EnsureNodeInstalled(false);
                    LaunchApp(rootDir);
                }
                catch (Exception ex)
                {
                    Log("Launch error: " + ex.Message);
                    MessageBox.Show("Could not launch:\n" + ex.Message, "StudyWithBuddy", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
                finally
                {
                    SetBusy(false);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        private void RunFullSetup(string rootDir, string apiKey, bool createShortcut, bool autoLaunch, bool installBackend)
        {
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | SecurityProtocolType.Tls11 | SecurityProtocolType.Tls;

            // Step 1: Ensure Project Files
            SetProgress(8, "Step 1/6: Checking project files...");
            if (!Directory.Exists(rootDir))
            {
                Directory.CreateDirectory(rootDir);
            }
            string frontendDir = Path.Combine(rootDir, "frontend");
            string pkgJson = Path.Combine(frontendDir, "package.json");

            if (!File.Exists(pkgJson))
            {
                Log("frontend/package.json not found. Downloading latest StudyWithBuddy from GitHub...");
                DownloadAndExtractRepo(rootDir);
                if (!File.Exists(pkgJson))
                {
                    throw new Exception("Could not locate frontend/package.json after downloading repository.");
                }
            }
            Log("Project verified at: " + rootDir);

            // Step 2: Check / Install Node.js
            SetProgress(22, "Step 2/6: Checking Node.js & npm...");
            RefreshProcessPath();
            EnsureNodeInstalled(true);

            // Step 3: Install Frontend npm dependencies
            SetProgress(42, "Step 3/6: Installing frontend packages (this may take 1-3 minutes on first run)...");
            Log("Running npm install --legacy-peer-deps inside frontend/ ...");
            int npmExit = RunCommandStream(
                "cmd.exe",
                "/c \"set CI=1 && call \"" + resolvedNpmCmd + "\" install --legacy-peer-deps --no-audit --no-fund\"",
                frontendDir
            );
            if (npmExit != 0)
            {
                throw new Exception("npm install failed with exit code " + npmExit + ". Check internet connection and try again.");
            }
            Log("Frontend dependencies installed successfully!");

            // Step 4: Optional Backend Functions dependencies
            string functionsDir = Path.Combine(rootDir, "backend", "functions");
            if (installBackend && File.Exists(Path.Combine(functionsDir, "package.json")))
            {
                SetProgress(68, "Step 4/6: Installing backend Cloud Functions dependencies...");
                Log("Running npm install inside backend/functions/ ...");
                int fnExit = RunCommandStream(
                    "cmd.exe",
                    "/c \"set CI=1 && call \"" + resolvedNpmCmd + "\" install --no-audit --no-fund\"",
                    functionsDir
                );
                if (fnExit != 0)
                {
                    Log("Warning: backend/functions npm install exited with code " + fnExit + " (optional for local run).");
                }
            }
            else
            {
                SetProgress(68, "Step 4/6: Skipping optional Firebase Functions deploy packages.");
            }

            // Step 5: Environment Configuration (.env)
            SetProgress(80, "Step 5/6: Configuring environment (.env)...");
            ConfigureEnvFile(frontendDir, apiKey);

            // Step 6: Create Launcher & Desktop Shortcut
            SetProgress(90, "Step 6/6: Creating quick launcher and shortcut...");
            string batPath = CreateLauncherBatch(rootDir, frontendDir);
            if (createShortcut)
            {
                CreateDesktopShortcut(rootDir, batPath);
            }

            SetProgress(100, "Setup complete! StudyWithBuddy Pro is ready.");
            Log("====================================================");
            Log("INSTALLATION COMPLETE!");
            Log("You can launch anytime via Desktop shortcut or: " + batPath);
            Log("====================================================");

            if (autoLaunch)
            {
                LaunchApp(rootDir);
            }
            else
            {
                this.BeginInvoke((MethodInvoker)delegate
                {
                    MessageBox.Show(
                        "StudyWithBuddy Pro has been installed successfully!\n\nClick 'Launch App Now' or use your Desktop shortcut anytime.",
                        "Setup Complete",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                });
            }
        }

        private void DownloadAndExtractRepo(string targetDir)
        {
            string zipPath = Path.Combine(Path.GetTempPath(), "StudyWithBuddy-main.zip");
            string extractTemp = Path.Combine(Path.GetTempPath(), "swb_extract_" + Guid.NewGuid().ToString("N").Substring(0, 8));

            Log("Downloading " + REPO_ZIP_URL + " ...");
            using (WebClient wc = new WebClient())
            {
                wc.Headers.Add("User-Agent", "StudyWithBuddy-Setup/2.0");
                wc.DownloadFile(REPO_ZIP_URL, zipPath);
            }

            Log("Extracting archive...");
            Directory.CreateDirectory(extractTemp);
            RunCommandStream(
                "powershell.exe",
                "-NoProfile -ExecutionPolicy Bypass -Command \"Expand-Archive -Path '" + zipPath + "' -DestinationPath '" + extractTemp + "' -Force\"",
                Path.GetTempPath()
            );

            string[] subDirs = Directory.GetDirectories(extractTemp);
            if (subDirs.Length == 0)
            {
                throw new Exception("Downloaded archive was empty.");
            }
            string extractedRoot = subDirs[0];
            CopyDirectory(extractedRoot, targetDir);

            try { File.Delete(zipPath); } catch { }
            try { Directory.Delete(extractTemp, true); } catch { }
        }

        private static void CopyDirectory(string sourceDir, string destDir)
        {
            Directory.CreateDirectory(destDir);
            foreach (string file in Directory.GetFiles(sourceDir))
            {
                string destFile = Path.Combine(destDir, Path.GetFileName(file));
                File.Copy(file, destFile, true);
            }
            foreach (string sub in Directory.GetDirectories(sourceDir))
            {
                string destSub = Path.Combine(destDir, Path.GetFileName(sub));
                CopyDirectory(sub, destSub);
            }
        }

        private void RefreshProcessPath()
        {
            string machinePath = Environment.GetEnvironmentVariable("Path", EnvironmentVariableTarget.Machine) ?? "";
            string userPath = Environment.GetEnvironmentVariable("Path", EnvironmentVariableTarget.User) ?? "";
            string programFilesNode = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs");
            string localAppDataNode = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "nodejs");
            string npmGlobal = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "npm");

            string combined = programFilesNode + ";" + localAppDataNode + ";" + npmGlobal + ";" + userPath + ";" + machinePath;
            Environment.SetEnvironmentVariable("Path", combined, EnvironmentVariableTarget.Process);

            if (File.Exists(Path.Combine(programFilesNode, "node.exe")))
            {
                resolvedNodeExe = Path.Combine(programFilesNode, "node.exe");
                resolvedNpmCmd = File.Exists(Path.Combine(programFilesNode, "npm.cmd"))
                    ? Path.Combine(programFilesNode, "npm.cmd")
                    : "npm.cmd";
            }
            else if (File.Exists(Path.Combine(localAppDataNode, "node.exe")))
            {
                resolvedNodeExe = Path.Combine(localAppDataNode, "node.exe");
                resolvedNpmCmd = File.Exists(Path.Combine(localAppDataNode, "npm.cmd"))
                    ? Path.Combine(localAppDataNode, "npm.cmd")
                    : "npm.cmd";
            }
            else
            {
                resolvedNodeExe = "node.exe";
                resolvedNpmCmd = "npm.cmd";
            }
        }

        private int GetNodeMajorVersion()
        {
            try
            {
                string output;
                int code = RunCommandCapture(resolvedNodeExe, "-v", Environment.CurrentDirectory, out output);
                if (code == 0 && !string.IsNullOrEmpty(output))
                {
                    Match m = Regex.Match(output.Trim(), @"v?(\d+)\.");
                    if (m.Success)
                    {
                        return int.Parse(m.Groups[1].Value);
                    }
                }
            }
            catch { }
            return 0;
        }

        private void EnsureNodeInstalled(bool allowInstall)
        {
            int major = GetNodeMajorVersion();
            if (major >= 18)
            {
                string verOut;
                RunCommandCapture(resolvedNodeExe, "-v", Environment.CurrentDirectory, out verOut);
                Log("Detected Node.js " + verOut.Trim() + " (compatible).");
                return;
            }

            if (!allowInstall)
            {
                throw new Exception("Node.js 18+ is required. Run 'Install Dependencies & Launch' to auto-install Node.js LTS.");
            }

            Log("Node.js 18+ not found. Attempting automatic installation of Node.js LTS...");
            bool installed = false;

            // Try winget first
            try
            {
                string wingetCheck;
                if (RunCommandCapture("cmd.exe", "/c where winget", Environment.CurrentDirectory, out wingetCheck) == 0)
                {
                    Log("Installing Node.js LTS via winget...");
                    int wCode = RunCommandStream(
                        "winget",
                        "install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements --silent",
                        Environment.CurrentDirectory
                    );
                    RefreshProcessPath();
                    if (wCode == 0 && GetNodeMajorVersion() >= 18)
                    {
                        installed = true;
                        Log("Node.js LTS installed successfully via winget!");
                    }
                }
            }
            catch (Exception ex)
            {
                Log("winget attempt skipped: " + ex.Message);
            }

            // Fallback: Download official Node.js MSI
            if (!installed)
            {
                string msiPath = Path.Combine(Path.GetTempPath(), "swb-nodejs-lts-x64.msi");
                Log("Downloading official Node.js v22 LTS installer from nodejs.org ...");
                using (WebClient wc = new WebClient())
                {
                    wc.DownloadFile(NODE_MSI_URL, msiPath);
                }
                Log("Running Node.js installer (please accept UAC prompt if Windows asks)...");
                int msiExit = RunCommandStream("msiexec.exe", "/i \"" + msiPath + "\" /passive /norestart", Path.GetTempPath());
                try { File.Delete(msiPath); } catch { }
                RefreshProcessPath();

                if (msiExit != 0 && GetNodeMajorVersion() < 18)
                {
                    throw new Exception("Node.js installation did not complete (exit code " + msiExit + "). Please install Node.js 20+ from https://nodejs.org and re-run setup.");
                }
            }

            int finalMajor = GetNodeMajorVersion();
            if (finalMajor < 18)
            {
                throw new Exception("Node.js installed, but PATH refresh requires reopening setup once. Please close and run StudyWithBuddy-Setup.exe again.");
            }
            Log("Node.js v" + finalMajor + " verified and ready!");
        }

        private void ConfigureEnvFile(string frontendDir, string apiKey)
        {
            string envPath = Path.Combine(frontendDir, ".env");
            string examplePath = Path.Combine(frontendDir, ".env.example");

            if (!File.Exists(envPath))
            {
                if (File.Exists(examplePath))
                {
                    File.Copy(examplePath, envPath, false);
                    Log("Created frontend/.env from .env.example.");
                }
                else
                {
                    File.WriteAllText(envPath, "EXPO_PUBLIC_GEMINI_API_KEY=\r\n", Encoding.UTF8);
                    Log("Created starter frontend/.env file.");
                }
            }
            else
            {
                Log("Existing frontend/.env preserved.");
            }

            if (!string.IsNullOrEmpty(apiKey))
            {
                string[] lines = File.ReadAllLines(envPath, Encoding.UTF8);
                List<string> updated = new List<string>();
                bool replaced = false;
                foreach (string line in lines)
                {
                    if (line.TrimStart().StartsWith("EXPO_PUBLIC_GEMINI_API_KEY="))
                    {
                        updated.Add("EXPO_PUBLIC_GEMINI_API_KEY=" + apiKey);
                        replaced = true;
                    }
                    else
                    {
                        updated.Add(line);
                    }
                }
                if (!replaced)
                {
                    updated.Add("EXPO_PUBLIC_GEMINI_API_KEY=" + apiKey);
                }
                File.WriteAllLines(envPath, updated.ToArray(), Encoding.UTF8);
                Log("Saved Gemini API Key into frontend/.env.");
            }
        }

        private string CreateLauncherBatch(string rootDir, string frontendDir)
        {
            string batPath = Path.Combine(rootDir, "Start-StudyWithBuddy.bat");
            StringBuilder sb = new StringBuilder();
            sb.AppendLine("@echo off");
            sb.AppendLine("title StudyWithBuddy Pro");
            sb.AppendLine("set \"PATH=C:\\Program Files\\nodejs;%LOCALAPPDATA%\\Programs\\nodejs;%APPDATA%\\npm;%PATH%\"");
            sb.AppendLine("cd /d \"%~dp0frontend\"");
            sb.AppendLine("echo Starting StudyWithBuddy Pro (Web + Expo Go QR)...");
            sb.AppendLine("echo Browser will open automatically once Metro finishes bundling.");
            sb.AppendLine("call npm.cmd run web");
            sb.AppendLine("pause");
            File.WriteAllText(batPath, sb.ToString(), Encoding.ASCII);
            Log("Created launcher script: " + batPath);
            return batPath;
        }

        private void CreateDesktopShortcut(string rootDir, string batPath)
        {
            try
            {
                string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string lnkPath = Path.Combine(desktop, "StudyWithBuddy Pro.lnk");
                string icoPath = Path.Combine(rootDir, "installer", "app.ico");
                string iconLine = File.Exists(icoPath)
                    ? "$s.IconLocation = '" + icoPath.Replace("'", "''") + "';"
                    : "";

                string psScript = "$w = New-Object -ComObject WScript.Shell; " +
                    "$s = $w.CreateShortcut('" + lnkPath.Replace("'", "''") + "'); " +
                    "$s.TargetPath = '" + batPath.Replace("'", "''") + "'; " +
                    "$s.WorkingDirectory = '" + rootDir.Replace("'", "''") + "'; " +
                    "$s.Description = 'Launch StudyWithBuddy Pro'; " +
                    iconLine +
                    "$s.Save();";

                string outStr;
                RunCommandCapture("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -Command \"" + psScript + "\"", rootDir, out outStr);
                Log("Created Desktop shortcut: StudyWithBuddy Pro.lnk");
            }
            catch (Exception ex)
            {
                Log("Note: Could not create Desktop shortcut (" + ex.Message + ")");
            }
        }

        public static void LaunchApp(string rootDir)
        {
            string frontendDir = Path.Combine(rootDir, "frontend");
            if (!Directory.Exists(frontendDir))
            {
                throw new Exception("frontend folder not found at " + frontendDir);
            }

            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = "cmd.exe";
            psi.Arguments = "/k \"set \"PATH=C:\\Program Files\\nodejs;%LOCALAPPDATA%\\Programs\\nodejs;%APPDATA%\\npm;%PATH%\" && cd /d \"" + frontendDir + "\" && title StudyWithBuddy Pro Server && call npm.cmd run web\"";
            psi.WorkingDirectory = frontendDir;
            psi.UseShellExecute = true;
            Process.Start(psi);

            // Wait briefly for port 8081 in case browser doesn't auto-open
            Thread opener = new Thread(delegate()
            {
                for (int i = 0; i < 30; i++)
                {
                    Thread.Sleep(1500);
                    if (IsPortOpen("127.0.0.1", 8081))
                    {
                        break;
                    }
                }
            });
            opener.IsBackground = true;
            opener.Start();
        }

        private static bool IsPortOpen(string host, int port)
        {
            try
            {
                using (TcpClient client = new TcpClient())
                {
                    IAsyncResult ar = client.BeginConnect(host, port, null, null);
                    bool ok = ar.AsyncWaitHandle.WaitOne(400);
                    if (ok && client.Connected)
                    {
                        client.EndConnect(ar);
                        return true;
                    }
                }
            }
            catch { }
            return false;
        }

        private int RunCommandStream(string fileName, string arguments, string workingDir)
        {
            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = fileName;
            psi.Arguments = arguments;
            psi.WorkingDirectory = workingDir;
            psi.RedirectStandardOutput = true;
            psi.RedirectStandardError = true;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;

            using (Process proc = new Process())
            {
                proc.StartInfo = psi;
                proc.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e)
                {
                    if (!string.IsNullOrEmpty(e.Data)) Log(e.Data);
                };
                proc.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e)
                {
                    if (!string.IsNullOrEmpty(e.Data)) Log(e.Data);
                };
                proc.Start();
                proc.BeginOutputReadLine();
                proc.BeginErrorReadLine();
                proc.WaitForExit();
                return proc.ExitCode;
            }
        }

        private int RunCommandCapture(string fileName, string arguments, string workingDir, out string output)
        {
            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = fileName;
            psi.Arguments = arguments;
            psi.WorkingDirectory = workingDir;
            psi.RedirectStandardOutput = true;
            psi.RedirectStandardError = true;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;

            using (Process proc = Process.Start(psi))
            {
                string stdout = proc.StandardOutput.ReadToEnd();
                string stderr = proc.StandardError.ReadToEnd();
                proc.WaitForExit();
                output = (stdout + "\n" + stderr).Trim();
                return proc.ExitCode;
            }
        }

        [STAThread]
        public static void Main(string[] args)
        {
            if (args.Length > 0 && args[0] == "--launch")
            {
                string exeDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
                LaunchApp(exeDir);
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupForm());
        }
    }
}
