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
