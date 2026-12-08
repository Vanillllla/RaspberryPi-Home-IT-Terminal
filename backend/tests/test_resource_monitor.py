import importlib.util
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


path = Path(__file__).resolve().parents[2] / "widgets/resource-monitor/logic/collector.py"
spec = importlib.util.spec_from_file_location("resource_collector", path)
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)


class ResourceCollectorTest(unittest.TestCase):
    def test_linux_counters_cpu_sensor_selection_and_missing_readings(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "stat").write_text("cpu  10 5 5 60 10 0 0 10 7 3\n")
            self.assertEqual(collector.cpu_times(root), (100, 70))
            self.assertEqual(collector.cpu_percent((100, 70), (140, 80)), 75)
            self.assertIsNone(collector.cpu_percent((140, 80), (140, 80)))
            (root / "meminfo").write_text("MemTotal: 1000 kB\nMemFree: 100 kB\nMemAvailable: 600 kB\n")
            self.assertEqual(collector.ram_percent(root), 40)
            sensors = root / "hwmon/hwmon0"
            sensors.mkdir(parents=True)
            (sensors / "name").write_text("nvme")
            (sensors / "temp1_input").write_text("84000")
            self.assertIsNone(collector.cpu_temperature(root))
            zone = root / "thermal/thermal_zone0"
            zone.mkdir(parents=True)
            (zone / "type").write_text("cpu-thermal")
            (zone / "temp").write_text("52100")
            self.assertEqual(collector.cpu_temperature(root), 52.1)
            (sensors / "name").write_text("coretemp")
            (sensors / "temp1_label").write_text("Package id 0")
            self.assertEqual(collector.cpu_temperature(root), 84)
            with patch.object(collector, "gpu_temperatures", side_effect=AssertionError), patch.object(collector.time, "sleep"):
                self.assertEqual(collector.collect(False, proc=root, sys_class=root)["gpus"], [])

    def test_all_nvidia_cards_and_driver_failure(self):
        output = "0, First GPU, 51\n1, Second GPU, 62\n2, Third GPU, N/A\n"
        with patch.object(collector.shutil, "which", return_value="/usr/bin/nvidia-smi"), patch.object(collector.subprocess, "run") as run:
            run.return_value.stdout = output
            self.assertEqual([gpu["temperature"] for gpu in collector.gpu_temperatures()], [51, 62, None])
            self.assertEqual(run.call_args.args[0], ["/usr/bin/nvidia-smi", "--query-gpu=index,name,temperature.gpu",
                                                    "--format=csv,noheader,nounits"])
            run.side_effect = subprocess.TimeoutExpired("nvidia-smi", 2)
            self.assertEqual(collector.gpu_temperatures(), [])
