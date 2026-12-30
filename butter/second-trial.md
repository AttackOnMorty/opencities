# Butter's second trial of the timing job, 30 December 2026

`oc-zero@live.service` ran from 12:49:54 to 12:54:46 UTC and failed. The times below are Butter's own clock, 10 hours behind UTC. Two things are left out: the five lines of firewall rules at the start, and the long sandbox command in the error.

- It was a dry run of pull request 1483, head 9cdfe172a on base 129f44e05.
- Both warm-ups of `fr/paris` finished. The first judged visit, `a 1`, was discarded three times because the graphics chip was low or unseen for 164 to 219 ms of the 335 to 364 ms of opening.
- No `result.json` was written. `/run/oc-zero-live/` was empty at 13:17 UTC.

```text
02:49:54.9 systemd[1]: Starting oc-zero@live.service...
02:49:54.9 python3[57079]: Waiting for 30 seconds of idle time
02:50:30.9 python3[57079]: Dry run 52750277909-1 1483 {'run': 52750277909, 'attempt': 1, 'head': '9cdfe172abc3b0f4b69f02459c3162a7a4a3c89d', 'base': '129f44e057dee7d18620e83b841b95b8aa991439'}
02:52:58.3 python3[57286]: GPU in fr/paris b 0: a warm-up, so not judged, low or unseen for about 420.2 of the 500.4 ms of opens with up to 72.7 ms between readings, at 0.129 s
02:52:58.3 python3[57286]:   loading: 2 of 11 readings low, util1 100, pstate 1; the others util1 16 to 56, pstate 1 to 4; new work in 6, 59 ms and 113 jobs; low at 0.092 to 0.119 s
02:52:58.3 python3[57286]:   opens: 7 of 21 readings low, util1 100, pstate 1; 2 looked low without new work, util1 100, pstate 1; the others util1 15 to 72, pstate 1; new work in 9, 189 ms and 731 jobs; low at 0.129, 0.201 to 0.211, 0.268 to 0.322, 0.366 s
02:52:58.3 python3[57286]:   after opens: 1 of 5405 readings low, util1 100, pstate 1; the others util1 8 to 100, pstate 1 to 8; new work in 2366, 53810 ms and 2332 jobs; low at 0.77 s
02:52:58.4 python3[57286]: fr/paris b 0 500 [ 31.4, 24.2, 27.3 ]
02:54:14.0 python3[57286]: GPU in fr/paris a 0: a warm-up, so not judged, low or unseen for about 289.9 of the 453.6 ms of opens with up to 72.6 ms between readings, at 0.124 s
02:54:14.0 python3[57286]:   opens: 2 of 20 readings low, util1 100, pstate 1; the others util1 22 to 88, pstate 1; new work in 9, 161 ms and 633 jobs; low at 0.197 to 0.206 s
02:54:14.1 python3[57286]: fr/paris a 0 453 [ 31.4, 24.2, 27.3 ]
02:54:24.8 python3[57286]: GPU in fr/paris a 1: discarded, low or unseen for about 196.9 of the 342.9 ms of opens
02:54:24.8 python3[57286]:   opens: 14 of 35 readings low, util1 97 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 32 to 92, pstate 1; 12 of them slow, and no util1 came to say how busy; new work in 23, 177 ms and 516 jobs; low at 0.102 to 0.152, 0.182 to 0.191, 0.212 to 0.222, 0.242 to 0.252, 0.283, 0.304 s
02:54:24.9 python3[57286]: GPU low or unseen while timing; discarded attempt 1
02:54:35.5 python3[57286]: GPU in fr/paris a 1: discarded, low or unseen for about 164 of the 334.8 ms of opens
02:54:35.5 python3[57286]:   opens: 10 of 34 readings low, util1 97 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 25 to 89, pstate 1; 9 of them slow, and no util1 came to say how busy; new work in 23, 176 ms and 518 jobs; low at 0.1, 0.14, 0.16 to 0.169, 0.19 to 0.211, 0.241, 0.261, 0.282 s
02:54:35.6 python3[57286]: GPU low or unseen while timing; discarded attempt 2
02:54:46.3 python3[57286]: GPU in fr/paris a 1: discarded, low or unseen for about 218.5 of the 364.1 ms of opens
02:54:46.3 python3[57286]:   loading: 1 of 10 readings low, util1 95, pstate 1; the others util1 12 to 62, pstate 1 to 4; new work in 4, 33 ms and 44 jobs; low at 0.093 s
02:54:46.3 python3[57286]:   opens: 15 of 37 readings low, util1 96 to 100, pstate 1; 1 looked low without new work, util1 100, pstate 1; the others util1 26 to 94, pstate 1; 13 of them slow, and no util1 came to say how busy; new work in 23, 185 ms and 539 jobs; low at 0.103 to 0.123, 0.143 to 0.164, 0.184, 0.204 to 0.214, 0.234 to 0.245, 0.275 to 0.285, 0.305 to 0.317 s
02:54:46.4 python3[57286]: GPU low or unseen while timing; discarded attempt 3
02:54:46.4 python3[57286]: file:///app/site/scripts/gpu-state.mjs:172
02:54:46.4 python3[57286]:   throw Error("GPU stayed low or unseen after two retries");
02:54:46.4 python3[57286]:         ^
02:54:46.4 python3[57286]: Error: GPU stayed low or unseen after two retries
02:54:46.4 python3[57286]:     at pacedVisit (file:///app/site/scripts/gpu-state.mjs:172:9)
02:54:46.4 python3[57286]:     at async measure (file:///app/site/scripts/frames.mjs:237:32)
02:54:46.4 python3[57286]:     at async file:///app/site/scripts/butter.mjs:19:15
02:54:46.4 python3[57286]: Node.js v26.13.1
02:54:46.5 python3[57079]: Traceback (most recent call last):
02:54:46.5 python3[57079]:   File "/run/oc-manual/zero1065/check-live.py", line 88, in <module>
02:54:46.5 python3[57079]:     w["measure"](folder, key, number, identity, builds)
02:54:46.5 python3[57079]:     ~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
02:54:46.5 python3[57079]:   File "/opt/oc/site/scripts/butter.py", line 192, in measure
02:54:46.5 python3[57079]:     measured = sandbox(folder)
02:54:46.5 python3[57079]:   File "/run/oc-manual/zero1065/check-live.py", line 58, in sandbox_and_save
02:54:46.5 python3[57079]:     measured = sandbox(folder)
02:54:46.5 python3[57079]:   File "/opt/oc/site/scripts/butter.py", line 172, in sandbox
02:54:46.5 python3[57079]:     subprocess.run(args, check=True, timeout=180 if probe else 14400, stdin=subprocess.DEVNULL,
02:54:46.5 python3[57079]:     ~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
02:54:46.5 python3[57079]:                    env={"PATH": "/usr/bin"}, stdout=out)
02:54:46.5 python3[57079]:                    ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
02:54:46.5 python3[57079]:   File "/usr/lib/python3.14/subprocess.py", line 578, in run
02:54:46.5 python3[57079]:     raise CalledProcessError(retcode, process.args,
02:54:46.5 python3[57079]:                              output=stdout, stderr=stderr)
02:54:46.5 python3[57079]: subprocess.CalledProcessError: Command '[the sandbox command, left out]' returned non-zero exit status 1.
02:54:46.5 systemd[1]: oc-zero@live.service: Main process exited, code=exited, status=1/FAILURE
02:54:46.5 systemd[1]: oc-zero@live.service: Failed with result 'exit-code'.
02:54:46.5 systemd[1]: Failed to start oc-zero@live.service.
02:54:46.5 systemd[1]: oc-zero@live.service: Consumed 2min 7.687s CPU time over 4min 51.593s wall clock time, 2.5G memory peak.
```
