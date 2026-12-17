using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Threading;

[assembly: AssemblyTitle("Token Monitor Startup Agent")]
[assembly: AssemblyDescription("Starts Token Monitor when a configured AI application opens")]
[assembly: AssemblyProduct("Token Monitor")]
[assembly: AssemblyVersion("1.0.0.0")]

internal static class StartupAgent
{
    // Only the application executable supplied by Token Monitor is accepted.
    // No shell, script interpreter, network access or process injection.
    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length != 1 || !Path.IsPathRooted(args[0])) return 2;
        string exe;
        try { exe = Path.GetFullPath(args[0]); } catch { return 2; }
        string agent = Assembly.GetExecutingAssembly().Location;
        string root = Path.GetFullPath(Path.Combine(Path.GetDirectoryName(agent), "..", ".."));
        if (!String.Equals(Path.GetDirectoryName(exe), root.TrimEnd('\\'), StringComparison.OrdinalIgnoreCase)
            || !File.Exists(exe) || !exe.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)
            || Path.GetFileName(exe).StartsWith("Uninstall", StringComparison.OrdinalIgnoreCase)) return 2;
        using (var mutex = new Mutex(false, @"Local\TokenMonitorStartupAgent"))
        {
            bool owned;
            try { owned = mutex.WaitOne(0); } catch (AbandonedMutexException) { owned = true; }
            if (!owned) return 0;
            try
            {
                string[] names = { "Claude", "Codex", "Code", "Code - Insiders" };
                while (true)
                {
                    foreach (string name in names)
                    {
                        foreach (Process process in Process.GetProcessesByName(name))
                        {
                            using (process)
                            {
                                try
                                {
                                    if (process.MainWindowHandle == IntPtr.Zero) continue;
                                    Process.Start(new ProcessStartInfo(exe, "--start-in-tray") { UseShellExecute = false, WorkingDirectory = root });
                                    return 0;
                                }
                                catch (System.ComponentModel.Win32Exception) { }
                                catch (InvalidOperationException) { }
                            }
                        }
                    }
                    Thread.Sleep(5000);
                }
            }
            finally { mutex.ReleaseMutex(); }
        }
    }
}
