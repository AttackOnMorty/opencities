# Butter: how the third trial ended

Read over SSH on 2026-12-30 at 17:00 UTC, without sudo. Nothing was started, stopped or changed.

## The trial failed after half an hour

- **Unit:** `oc-trial` was a one-time user unit from `systemd-run`, so it no longer exists. The journal still has it.
- **Started:** 13:09:08 UTC. **Ended:** 13:39:43 UTC, with exit code 1 (`Failed with result 'exit-code'`). It used 24 minutes of CPU time and at most 2.6 GB of memory.
- **Why:** London's side `a`, second visit, was thrown away three times, because the GPU ran at a low speed for much of the turn (visits 1 and 3) or of the low flight (visit 2). `gpu-state.mjs` then stops with "GPU stayed low or unseen after two retries".
- **Result file:** none. `trial.py` writes `result.json` only at the end.

## Start scripts

There is one `start-live*.sh`:

| File | Date (UTC) | Size | sha256 |
| --- | --- | --- | --- |
| `start-live.sh` | 2026-12-30 11:54:27 | 11607 | `39c17a4a8bfd344a5fa343be9d905a805f058bb841a24b0baa2c03f45bc81b68` |

## Timers and publisher

- `oc-publish.timer` and `oc-timing.timer`: disabled and inactive. No other oc timer is listed.
- `oc-publish.service`: inactive.
- Only `oc-fence.service` (active, exited) and `oc-squid.service` (running) are active. No trial, measuring or publishing process runs.

## Not readable without sudo

The folder of the timing service, `/var/lib/oc-timing`.

## The last 60 of the log's 155 lines

The home folder is shortened to `~`.

```text
gb/london a 1 480 [ 35.9, 30.9, 26.6 ]
GPU in gb/london b 1: kept, low or unseen for about 210.3 of the 464.9 ms of opens
  loading: 1 of 11 readings low, util1 100, pstate 1; 6 looked low without new work, util1 100, pstate 2; the others util1 13 to 64, pstate 1; new work in 4, 40 ms and 63 jobs; low at 0.091 s
  opens: 16 of 47 readings low, util1 96 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 23 to 93, pstate 1; new work in 23, 193 ms and 616 jobs; low at 0.111, 0.131, 0.161 to 0.191, 0.221 to 0.303, 0.323 s
DATA {"low":false,"opens":464.5999994277954,"parts":{"turn":[35.69999980926514,47.60000038146973,51.40000057220459],"low":[30.899999618530273,46,47.39999961853027],"across":[26.59999942779541,32.70000076293945,34]}}
gb/london b 1 465 [ 35.7, 30.9, 26.6 ]
GPU in gb/london b 2: discarded, low or unseen for about 223.4 of the 474.7 ms of opens, low or unseen for about 6319.2 of the 8997.6 ms of turn, no new work for up to 170.6 ms of turn
  loading: 1 of 10 readings low, util1 100, pstate 1; the others util1 14 to 71, pstate 1; new work in 4, 32 ms and 48 jobs; low at 0.081 s
  opens: 15 of 48 readings low, util1 96 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 27 to 87, pstate 1; new work in 24, 193 ms and 632 jobs; low at 0.111 to 0.131, 0.151 to 0.161, 0.181 to 0.193, 0.213, 0.234, 0.254 to 0.294, 0.314 s
  after opens: 5 of 4762 readings low, util1 100, pstate 3; 14 looked low without new work, util1 100, pstate 3; the others util1 10 to 100, pstate 1 to 8; new work in 2208, 47510 ms and 2253 jobs; low at 41.831, 41.871, 41.911, 41.951, 41.992 s
  turn: 625 of 892 readings low (572 without new work yet), util1 100, pstate 1; the others util1 100, pstate 8; new work in 122, 8549 ms and 120 jobs; low at 51.187 to 57.488 s
  after turn: 1 of 1 readings low, util1 100, pstate 1; new work in 1, 88 ms and 1 jobs; low at 57.496 s
GPU low or unseen while timing; discarded attempt 1
GPU in gb/london b 2: kept, low or unseen for about 184.9 of the 467.3 ms of opens
  loading: 2 of 10 readings low, util1 97 to 100, pstate 1; the others util1 13 to 54, pstate 1; new work in 4, 33 ms and 38 jobs; low at 0.082 to 0.092 s
  opens: 15 of 47 readings low, util1 96 to 100, pstate 1; 2 looked low without new work, util1 100, pstate 1; the others util1 26 to 92, pstate 1; new work in 22, 193 ms and 626 jobs; low at 0.098 to 0.151, 0.182 to 0.192, 0.211 to 0.231, 0.251, 0.282 to 0.292 s
  after opens: 7 of 4612 readings low, util1 100, pstate 3; 20 looked low without new work, util1 100, pstate 3; the others util1 11 to 100, pstate 1 to 8; new work in 2209, 45999 ms and 2254 jobs; low at 42.55, 42.59, 42.631, 42.67, 42.71, 42.751, 42.791 s
DATA {"low":false,"opens":467.1000003814697,"parts":{"turn":[35.80000019073486,47.5,52.19999980926514],"low":[30.600000381469727,46,47.20000076293945],"across":[26.699999809265137,32.69999980926514,34.39999961853027]}}
gb/london b 2 467 [ 35.8, 30.6, 26.7 ]
GPU in gb/london a 2: discarded, low or unseen for about 183 of the 478 ms of opens, low or unseen for about 6647.3 of the 9261.4 ms of turn, no new work for up to 171.7 ms of turn
  opens: 12 of 48 readings low, util1 95 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 39 to 100, pstate 1 to 4; new work in 24, 185 ms and 618 jobs; low at 0.112, 0.133 to 0.163, 0.184 to 0.194, 0.234, 0.264, 0.285 to 0.305 s
  after opens: 17 of 4617 readings low, util1 100, pstate 3; 44 looked low without new work, util1 100, pstate 3; the others util1 10 to 100, pstate 4 to 8; new work in 2095, 46044 ms and 2146 jobs; low at 24.203 to 24.213, 24.243, 39.917, 39.957, 39.998, 40.038, 40.078, 40.41 s and 8 more times
  turn: 658 of 919 readings low (600 without new work yet), util1 100, pstate 1; the others util1 100, pstate 8; new work in 126, 8790 ms and 120 jobs; low at 49.656 to 56.285 s
  after turn: 1 of 2 readings low, util1 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; new work in 1, 96 ms and 1 jobs; low at 56.294 s
GPU low or unseen while timing; discarded attempt 1
GPU in gb/london a 2: discarded, low or unseen for about 226.3 of the 481.8 ms of opens, low or unseen for about 2070.3 of the 5269.6 ms of low
  opens: 17 of 49 readings low, util1 96 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 25 to 91, pstate 1; new work in 24, 200 ms and 595 jobs; low at 0.098 to 0.101, 0.121, 0.141 to 0.151, 0.181 to 0.192, 0.212 to 0.223, 0.243 to 0.293, 0.313 to 0.323 s
  after opens: 1 of 4285 readings low, util1 100, pstate 3; 2 looked low without new work, util1 100, pstate 3; the others util1 11 to 100, pstate 1 to 8; new work in 2115, 42690 ms and 2169 jobs; low at 31.074 s
  low: 205 of 524 readings low (177 without new work yet), util1 100, pstate 1; the others util1 100, pstate 7 to 8; new work in 125, 5108 ms and 121 jobs; low at 51.677 to 53.737 s
GPU low or unseen while timing; discarded attempt 2
GPU in gb/london a 2: discarded, low or unseen for about 206.3 of the 462 ms of opens, low or unseen for about 3419.8 of the 6913.2 ms of turn, no new work for up to 121.2 ms of turn
  loading: 1 of 10 readings low, util1 100, pstate 1; the others util1 14 to 75, pstate 1; new work in 6, 40 ms and 40 jobs; low at 0.08 s
  opens: 17 of 47 readings low, util1 96 to 100, pstate 1; 2 looked low without new work, util1 100, pstate 1; the others util1 25 to 93, pstate 1; new work in 23, 193 ms and 628 jobs; low at 0.098 to 0.1, 0.121 to 0.132, 0.152 to 0.183, 0.213 to 0.284, 0.314 s
  turn: 338 of 686 readings low (302 without new work yet), util1 100, pstate 1 to 2; the others util1 100, pstate 8; new work in 126, 6589 ms and 120 jobs; low at 50.304 to 53.707 s
  after turn: 1 of 1 readings low, util1 100, pstate 1; new work in 1, 88 ms and 1 jobs; low at 53.714 s
GPU low or unseen while timing; discarded attempt 3
file:///app/site/scripts/gpu-state.mjs:174
  throw Error("GPU stayed low or unseen after two retries");
        ^

Error: GPU stayed low or unseen after two retries
    at pacedVisit (file:///app/site/scripts/gpu-state.mjs:174:9)
    at async measure (file:///app/site/scripts/frames.mjs:237:32)
    at async file:///app/site/scripts/butter.mjs:19:15

Node.js v26.13.1
Traceback (most recent call last):
  File "~/oc-trial/trial.py", line 30, in <module>
    out = butter.sandbox(folder)
  File "~/oc-trial/site/scripts/butter.py", line 172, in sandbox
    subprocess.run(args, check=True, timeout=180 if probe else 7200, stdin=subprocess.DEVNULL,
    ~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
                   env={"PATH": "/usr/bin"}, stdout=out)
                   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  File "~/oc-trial/trial.py", line 18, in run
    return real(args, **k)
  File "/usr/lib/python3.14/subprocess.py", line 578, in run
    raise CalledProcessError(retcode, process.args,
                             output=stdout, stderr=stderr)
subprocess.CalledProcessError: Command '['taskset', '-c', '4-7', 'bwrap', '--unshare-all', '--die-with-parent', '--new-session', '--clearenv', '--setenv', 'HOME', '/tmp/home', '--setenv', 'PATH', '/usr/bin', '--ro-bind', '/usr', '/usr', '--symlink', 'usr/bin', '/bin', '--symlink', 'usr/lib', '/lib', '--ro-bind', '/usr/local/lib/oc-compat/libcrypto.so.4', '/usr/lib/libcrypto.so.4', '--ro-bind', '/usr/local/lib/oc-compat/libssl.so.4', '/usr/lib/libssl.so.4', '--ro-bind', '/etc/fonts', '/etc/fonts', '--dev', '/dev', '--proc', '/proc', '--dev-bind', '/dev/dri/renderD128', '/dev/dri/renderD128', '--ro-bind', '/sys/devices/platform/soc/206400000.gpu', '/sys/devices/platform/soc/206400000.gpu', '--symlink', '/sys/devices/platform/soc/206400000.gpu/drm/renderD128', '/sys/dev/char/226:128', '--symlink', '/sys/devices/platform/soc/206400000.gpu/drm/renderD128', '/sys/class/drm/renderD128', '--dir', '/sys/bus/platform/drivers/asahi', '--ro-bind', '/sys/firmware/devicetree/base/soc/gpu@206400000', '/sys/firmware/devicetree/base/soc/gpu@206400000', '--size', '536870912', '--tmpfs', '/tmp', '--dir', '/tmp/home', '--size', '268435456', '--tmpfs', '/dev/shm', '--dir', '/home', '--ro-bind', '~/oc-trial/site/scripts', '/app/site/scripts', '--ro-bind', '/opt/oc/node_modules', '/app/node_modules', '--ro-bind', '~/oc-trial/job-8qd9syl2', '/input', '--chdir', '/app', '--ro-bind', '/usr/bin/node', '/runtime/node', '--', '/runtime/node', 'site/scripts/butter.mjs']' returned non-zero exit status 1.
```

## Added at 17:25 UTC: the computer itself

Read the same way: no sudo, and nothing changed.

- **Model:** Apple MacBook Air (13-inch, M2, 2022).
- **Fan:** none listed under `/sys/class/hwmon`. This model is built without one.
- **Power:** on its charger (`macsmc-ac` online). Battery at 84%, "Not charging", `power_now` 0.
- **Load:** 0.00, up 51 days.

| Temperature now, idle | °C |
| --- | --- |
| Battery Hotspot | 30.9 |
| `macsmc_battery` | 30.9 |
| NVMe, Composite | 31.9 |
| NAND Flash | 33.3 |
| Charge Regulator | 33.5 |
| WiFi/BT Module | 34.2 |
| `tas2764` (four speaker chips, no labels) | 36, 38, 36, 36 |

No sensor for the processor or the graphics chip is listed there. The graphics chip has only `temperature_raw` below.

The whole `agx_stats`, the same in four readings over 6 seconds. `busy_ns` and `jobs` stood still too, so the chip was idle and the other lines are what it last wrote while working:

```text
busy_ns 93749644935938
jobs 5972105
pstate 8
power_mw 4884
util1 100
util2 100
util3 100
util4 100
temperature_raw 34310
temperature_scale 8
```

## The kernel's log, 13:09 to 13:45 UTC

Readable. It holds 24 lines, and all of them are the firewall blocking packets on the local network. They are left out here because they hold addresses. There is nothing about the graphics chip, heat, memory or power.

## The first 95 of the log's 155 lines

```text
GPU in fr/paris b 0: a warm-up, so not judged, low or unseen for about 353.5 of the 510 ms of opens with up to 73.3 ms between readings, at 0.124 s
  loading: 1 of 12 readings low, util1 100, pstate 1; the others util1 13 to 94, pstate 1; new work in 7, 57 ms and 92 jobs; low at 0.122 s
  opens: 3 of 22 readings low, util1 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 18 to 51, pstate 1; new work in 7, 177 ms and 721 jobs; low at 0.197 to 0.279 s
DATA {"low":false,"opens":509.69999980926514,"parts":{"turn":[31.5,40,40.60000038146973],"low":[24.300000190734863,32.29999923706055,32.90000057220459],"across":[27.399999618530273,33.69999980926514,35]}}
fr/paris b 0 510 [ 31.5, 24.3, 27.4 ]
GPU in fr/paris a 0: a warm-up, so not judged, low or unseen for about 272.8 of the 453 ms of opens with up to 74.3 ms between readings, at 0.122 s
  loading: 1 of 12 readings low, util1 100, pstate 1; the others util1 15 to 90, pstate 1 to 4; new work in 6, 57 ms and 103 jobs; low at 0.11 s
  opens: 4 of 21 readings low, util1 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 60 to 90, pstate 1; new work in 9, 169 ms and 584 jobs; low at 0.197 to 0.206, 0.289 to 0.311 s
DATA {"low":false,"opens":452.69999980926514,"parts":{"turn":[31.5,40.10000038146973,40.69999980926514],"low":[24.300000190734863,32.19999980926514,32.69999980926514],"across":[27.399999618530273,33.69999980926514,34.90000057220459]}}
fr/paris a 0 453 [ 31.5, 24.3, 27.4 ]
GPU in fr/paris a 1: kept, low or unseen for about 145 of the 363.7 ms of opens
  opens: 11 of 37 readings low, util1 95 to 100, pstate 1; the others util1 27 to 91, pstate 1; new work in 24, 177 ms and 492 jobs; low at 0.098 to 0.111, 0.141, 0.2 to 0.221, 0.24 to 0.26, 0.304 s
DATA {"low":false,"opens":363.4000005722046,"parts":{"turn":[31.5,40,40.40000057220459],"low":[24.100000381469727,32.30000019073486,32.69999980926514],"across":[27.300000190734863,33.70000076293945,35]}}
fr/paris a 1 363 [ 31.5, 24.1, 27.3 ]
GPU in fr/paris b 1: kept, low or unseen for about 202.8 of the 350.8 ms of opens
  opens: 15 of 36 readings low, util1 96 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 27 to 94, pstate 1; new work in 23, 185 ms and 520 jobs; low at 0.103 to 0.123, 0.143 to 0.153, 0.173 to 0.183, 0.203, 0.224, 0.244 to 0.254, 0.294 to 0.314 s
DATA {"low":false,"opens":350.6000003814697,"parts":{"turn":[31.699999809265137,40,40.89999961853027],"low":[24.199999809265137,32.39999961853027,32.90000057220459],"across":[27.5,33.69999980926514,35]}}
fr/paris b 1 351 [ 31.7, 24.2, 27.5 ]
GPU in fr/paris b 2: kept, low or unseen for about 203 of the 364.8 ms of opens
  loading: 1 of 10 readings low, util1 100, pstate 1; the others util1 13 to 79, pstate 1 to 3; new work in 4, 32 ms and 47 jobs; low at 0.08 s
  opens: 13 of 37 readings low, util1 97 to 100, pstate 1; 4 looked low without new work, util1 100, pstate 1; the others util1 23 to 83, pstate 1; new work in 21, 169 ms and 482 jobs; low at 0.099, 0.12, 0.14, 0.16, 0.18, 0.201 to 0.21, 0.23, 0.26, 0.28 to 0.311 s
DATA {"low":false,"opens":364.6000003814697,"parts":{"turn":[31.600000381469727,39.89999961853027,40.5],"low":[24.300000190734863,32.10000038146973,32.79999923706055],"across":[27.40000057220459,34.30000019073486,35]}}
fr/paris b 2 365 [ 31.6, 24.3, 27.4 ]
GPU in fr/paris a 2: kept, low or unseen for about 152.4 of the 366.3 ms of opens
  opens: 11 of 37 readings low, util1 95 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 44 to 100, pstate 1 to 4; new work in 23, 177 ms and 496 jobs; low at 0.112 to 0.132, 0.152 to 0.173, 0.193, 0.213 to 0.244 s
DATA {"low":false,"opens":366.0999994277954,"parts":{"turn":[31.699999809265137,40.10000038146973,41.19999980926514],"low":[24.40000057220459,32.10000038146973,33.19999980926514],"across":[27.5,33.69999980926514,35]}}
fr/paris a 2 366 [ 31.7, 24.4, 27.5 ]
GPU in fr/paris a 3: kept, low or unseen for about 151.4 of the 369.7 ms of opens
  opens: 10 of 38 readings low, util1 95 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 68 to 94, pstate 1; new work in 23, 177 ms and 472 jobs; low at 0.122, 0.154 to 0.164, 0.185 to 0.204, 0.244 to 0.254, 0.275 to 0.285 s
DATA {"low":false,"opens":369.5,"parts":{"turn":[31.40000057220459,40,40.5],"low":[24.399999618530273,32.29999923706055,32.80000019073486],"across":[27.399999618530273,33.60000038146973,34.70000076293945]}}
fr/paris a 3 370 [ 31.4, 24.4, 27.4 ]
GPU in fr/paris b 3: kept, low or unseen for about 202.4 of the 342.8 ms of opens
  opens: 14 of 35 readings low, util1 96 to 100, pstate 1; 11 looked low without new work, util1 100, pstate 1; the others util1 55 to 92, pstate 1; new work in 22, 177 ms and 541 jobs; low at 0.111 to 0.121, 0.141, 0.161 to 0.192, 0.234 to 0.254, 0.274 to 0.294, 0.335 s
DATA {"low":false,"opens":342.69999980926514,"parts":{"turn":[31.5,40,40.70000076293945],"low":[24.199999809265137,32.10000038146973,32.69999980926514],"across":[27.40000057220459,33.69999980926514,35]}}
fr/paris b 3 343 [ 31.5, 24.2, 27.4 ]
GPU in fr/paris b 4: kept, low or unseen for about 116.5 of the 362 ms of opens
  loading: 1 of 10 readings low, util1 96, pstate 3; the others util1 14 to 56, pstate 1 to 3; new work in 5, 33 ms and 38 jobs; low at 0.091 s
  opens: 7 of 37 readings low, util1 96 to 100, pstate 1 to 3; the others util1 61 to 92, pstate 1 to 3; new work in 23, 169 ms and 506 jobs; low at 0.111 to 0.121, 0.14, 0.202 to 0.215, 0.277 to 0.288 s
DATA {"low":false,"opens":361.9000005722046,"parts":{"turn":[31.399999618530273,40,40.70000076293945],"low":[24.199999809265137,32.39999961853027,32.90000057220459],"across":[27.40000057220459,34.19999980926514,35]}}
fr/paris b 4 362 [ 31.4, 24.2, 27.4 ]
GPU in fr/paris a 4: kept, low or unseen for about 163.1 of the 343.3 ms of opens
  opens: 11 of 35 readings low, util1 95 to 100, pstate 1; 2 looked low without new work, util1 100, pstate 1; the others util1 24 to 94, pstate 1 to 2; new work in 22, 177 ms and 480 jobs; low at 0.112, 0.134 to 0.143, 0.163, 0.184 to 0.235, 0.284 s
  after opens: 4 of 5294 readings low, util1 100, pstate 3; 14 looked low without new work, util1 100, pstate 3; the others util1 10 to 100, pstate 1 to 8; new work in 2126, 52547 ms and 2109 jobs; low at 39.941, 39.981, 40.031, 40.082 s
DATA {"low":false,"opens":343.0999994277954,"parts":{"turn":[31.59999942779541,40.09999942779541,40.5],"low":[24.300000190734863,32.19999980926514,32.89999961853027],"across":[27.399999618530273,33.70000076293945,35.19999980926514]}}
fr/paris a 4 343 [ 31.6, 24.3, 27.4 ]
GPU in fr/paris a 5: kept, low or unseen for about 161.5 of the 343.5 ms of opens
  opens: 11 of 35 readings low, util1 100, pstate 1; 2 looked low without new work, util1 100, pstate 1; the others util1 58 to 93, pstate 1; new work in 23, 177 ms and 538 jobs; low at 0.15, 0.181 to 0.212, 0.232 to 0.252, 0.282, 0.302 to 0.313 s
  after opens: 6 of 5434 readings low, util1 100, pstate 3; 17 looked low without new work, util1 100, pstate 3; the others util1 9 to 100, pstate 1 to 8; new work in 2200, 53979 ms and 2171 jobs; low at 42.192, 42.232, 42.283, 42.303, 42.332, 42.382 s
DATA {"low":false,"opens":343.1000003814697,"parts":{"turn":[31.600000381469727,40.29999923706055,40.70000076293945],"low":[24.100000381469727,32.19999980926514,32.80000019073486],"across":[27.300000190734863,33.69999980926514,34.80000019073486]}}
fr/paris a 5 343 [ 31.6, 24.1, 27.3 ]
GPU in fr/paris b 5: kept, low or unseen for about 133.7 of the 374.1 ms of opens
  loading: 2 of 10 readings low, util1 100, pstate 1 to 3; 5 looked low without new work, util1 100, pstate 1; the others util1 11 to 50, pstate 3 to 4; new work in 5, 31 ms and 53 jobs; low at 0.01, 0.091 s
  opens: 9 of 38 readings low, util1 97 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 42 to 86, pstate 1 to 3; new work in 23, 177 ms and 473 jobs; low at 0.171 to 0.191, 0.212 to 0.224, 0.244 to 0.254, 0.274 to 0.285 s
  after opens: 27 of 5318 readings low, util1 100, pstate 3; 80 looked low without new work, util1 100, pstate 3; the others util1 8 to 100, pstate 1 to 8; new work in 2047, 52789 ms and 2042 jobs; low at 41.753, 41.803, 41.843, 41.893, 41.944, 41.994, 42.044, 42.135 s and 18 more times
DATA {"low":false,"opens":373.9000005722046,"parts":{"turn":[31.5,40,40.70000076293945],"low":[24.199999809265137,32.10000038146973,32.79999923706055],"across":[27.300000190734863,34,35.30000019073486]}}
fr/paris b 5 374 [ 31.5, 24.2, 27.3 ]
GPU in fr/paris b 6: kept, low or unseen for about 124.3 of the 337.2 ms of opens
  loading: 1 of 10 readings low, util1 100, pstate 3; 1 looked low without new work, util1 96, pstate 1; the others util1 15 to 75, pstate 1 to 4; new work in 5, 42 ms and 59 jobs; low at 0.082 s
  opens: 8 of 34 readings low, util1 97 to 100, pstate 1; 2 looked low without new work, util1 100, pstate 1; the others util1 25 to 94, pstate 1 to 2; new work in 23, 169 ms and 469 jobs; low at 0.141, 0.172 to 0.215, 0.234, 0.274 s
  after opens: 10 of 5924 readings low, util1 100, pstate 3; 25 looked low without new work, util1 100, pstate 3; the others util1 9 to 100, pstate 1 to 8; new work in 2351, 58890 ms and 2314 jobs; low at 25.437, 25.487, 25.508, 25.528 to 25.538, 34.975, 35.025, 35.075, 44.637 s and 1 more times
DATA {"low":false,"opens":337,"parts":{"turn":[31.699999809265137,40.10000038146973,40.5],"low":[24.199999809265137,32.19999980926514,32.80000019073486],"across":[27.5,33.69999980926514,34.80000019073486]}}
fr/paris b 6 337 [ 31.7, 24.2, 27.5 ]
GPU in fr/paris a 6: kept, low or unseen for about 191.6 of the 343.5 ms of opens
  opens: 13 of 35 readings low, util1 96 to 100, pstate 1; 2 looked low without new work, util1 97 to 100, pstate 1; the others util1 27 to 89, pstate 1; new work in 23, 184 ms and 520 jobs; low at 0.111, 0.141 to 0.151, 0.193 to 0.224, 0.244, 0.264, 0.284 to 0.314 s
  after opens: 37 of 5425 readings low, util1 100, pstate 3; 110 looked low without new work, util1 100, pstate 3; the others util1 9 to 100, pstate 1 to 8; new work in 2119, 53854 ms and 2101 jobs; low at 19.581, 19.6, 19.63, 19.681, 19.721, 27.873, 27.923, 43.769 s and 26 more times
DATA {"low":false,"opens":343.30000019073486,"parts":{"turn":[31.5,40.19999980926514,41.19999980926514],"low":[24.300000190734863,32.19999980926514,32.90000057220459],"across":[27.5,33.80000019073486,34.80000019073486]}}
fr/paris a 6 343 [ 31.5, 24.3, 27.5 ]
GPU in fr/paris a 7: kept, low or unseen for about 222.4 of the 357.6 ms of opens
  loading: 1 of 10 readings low, util1 96, pstate 3; the others util1 14 to 86, pstate 1 to 4; new work in 4, 32 ms and 34 jobs; low at 0.08 s
  opens: 15 of 37 readings low, util1 97 to 100, pstate 1; 14 looked low without new work, util1 100, pstate 1; the others util1 27 to 90, pstate 1 to 2; new work in 23, 176 ms and 550 jobs; low at 0.111, 0.141 to 0.161, 0.181 to 0.191, 0.211 to 0.241, 0.271 to 0.282, 0.302 to 0.312, 0.332 s
  after opens: 32 of 5328 readings low, util1 100, pstate 3; 113 looked low without new work, util1 100, pstate 1 to 3; the others util1 9 to 100, pstate 1 to 8; new work in 1999, 52890 ms and 1981 jobs; low at 23.225, 23.385 to 23.395, 23.436, 23.486, 23.536, 30.638, 30.687, 30.728 s and 23 more times
DATA {"low":false,"opens":357.30000019073486,"parts":{"turn":[31.600000381469727,40,40.70000076293945],"low":[24.399999618530273,32.20000076293945,33],"across":[27.5,33.79999923706055,35]}}
fr/paris a 7 357 [ 31.6, 24.4, 27.5 ]
GPU in fr/paris b 7: kept, low or unseen for about 183.3 of the 339.2 ms of opens
  opens: 11 of 34 readings low, util1 100, pstate 1; 11 looked low without new work, util1 100, pstate 1; the others util1 27 to 91, pstate 1; new work in 23, 168 ms and 505 jobs; low at 0.155, 0.185 to 0.215, 0.235, 0.255, 0.276, 0.307 to 0.317, 0.338 s
  after opens: 12 of 5828 readings low, util1 100, pstate 3; 42 looked low without new work, util1 100, pstate 1 to 3; the others util1 8 to 100, pstate 1 to 8; new work in 2114, 57918 ms and 2091 jobs; low at 30.406, 33.895 to 33.905, 33.946, 33.976, 33.996, 34.047, 34.097, 34.409 s and 3 more times
DATA {"low":false,"opens":339.1000003814697,"parts":{"turn":[31.600000381469727,40,40.5],"low":[24.299999237060547,32.10000038146973,33],"across":[27.399999618530273,33.69999980926514,34.70000076293945]}}
fr/paris b 7 339 [ 31.6, 24.3, 27.4 ]
fr/paris turn: paired change p50 0%, p95 -0.25%; B faster in 3/7
fr/paris low: paired change p50 -0.41%, p95 0%; B faster in 5/7
fr/paris across: paired change p50 0%, p95 0.3%; B faster in 2/7
GPU in gb/london b 0: a warm-up, so not judged, low or unseen for about 437.5 of the 654.1 ms of opens with up to 213.5 ms between readings, at 0.101 s
  loading: 1 of 10 readings low, util1 97, pstate 1; the others util1 14 to 62, pstate 1; new work in 4, 33 ms and 48 jobs; low at 0.09 s
  opens: 5 of 29 readings low, util1 97 to 100, pstate 1; 7 looked low without new work, util1 100, pstate 1; the others util1 13, pstate 1; new work in 6, 216 ms and 1214 jobs; low at 0.097 to 0.324, 0.36 s
DATA {"low":false,"opens":653.9000005722046,"parts":{"turn":[35.80000019073486,47.69999980926514,49.40000057220459],"low":[30.800000190734863,45.80000019073486,47.5],"across":[26.700000762939453,33.10000038146973,35.19999980926514]}}
gb/london b 0 654 [ 35.8, 30.8, 26.7 ]
GPU in gb/london a 0: a warm-up, so not judged, low or unseen for about 428.6 of the 668.4 ms of opens with up to 219.7 ms between readings, at 0.101 s
  opens: 4 of 31 readings low, util1 100, pstate 1; 25 looked low without new work, util1 100, pstate 1; the others util1 93, pstate 1; new work in 5, 224 ms and 1263 jobs; low at 0.32 to 0.33, 0.364, 0.516 s
  after opens: 15 of 4369 readings low, util1 100, pstate 3; 38 looked low without new work, util1 100, pstate 1 to 3; the others util1 10 to 100, pstate 1 to 8; new work in 2090, 43777 ms and 2164 jobs; low at 27.563 to 27.573, 27.603, 27.643, 27.684, 27.724, 27.764, 27.805, 27.845 s and 5 more times
DATA {"low":false,"opens":668.0999994277954,"parts":{"turn":[36,47.60000038146973,49.5],"low":[30.600000381469727,46,47.30000019073486],"across":[26.5,33.40000057220459,35.09999942779541]}}
gb/london a 0 668 [ 36, 30.6, 26.5 ]
GPU in gb/london a 1: kept, low or unseen for about 210.8 of the 480.1 ms of opens
  opens: 14 of 48 readings low, util1 96 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 64 to 92, pstate 1; new work in 23, 192 ms and 674 jobs; low at 0.122, 0.142 to 0.152, 0.171, 0.193 to 0.213, 0.233, 0.253, 0.273 to 0.313 s
  after opens: 6 of 4394 readings low, util1 100, pstate 3; 9 looked low without new work, util1 100, pstate 3; the others util1 12 to 100, pstate 1 to 8; new work in 2080, 43757 ms and 2124 jobs; low at 31.601, 31.641 to 31.652, 31.672 to 31.682, 31.722 s
DATA {"low":false,"opens":479.70000076293945,"parts":{"turn":[35.90000057220459,47.70000076293945,51.39999961853027],"low":[30.899999618530273,45.69999980926514,47.30000019073486],"across":[26.600000381469727,33.10000038146973,36]}}
```
