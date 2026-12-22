# sEMG signal monitor

Check whether a Bluetooth interruption can repeat a selection. The monitor generates a neutral surface electromyography stream inside the browser. It uses no personal data, Bluetooth permissions or physical hardware.

## Try a reconnection

1. Pause the stream and note the selection count. With reduced motion enabled, the stream starts paused.
2. Choose **Disconnect**, then **Reconnect**. A stored packet from the previous connection arrives again. The count should stay the same.
3. Choose **Send burst** at the initial 40 µV threshold. The count should increase by one. The event log gives the time and amplitude.
4. Choose **Add noise** and resume the stream. The signal clips. Selections stop until you clear the noise and the signal falls back to rest.
5. Choose **Run checks**. Compare the number of selections each input adds before and after the software change. Adjust the threshold to clear the results and run again. **Reset** restores the starting trace and settings.

## Signal and verification

Each notification carries 40 signed microvolt readings, a session identifier and a sequence number. The graph shows eight seconds of root mean square amplitude, with one value per 40 milliseconds of simulated time. The opening trace comes from the same generator as the stream. A manual burst advances the trace by 12 packets, even when paused.

The detector counts a rise to the threshold once. A new selection requires a return to 65% of the threshold or lower. A reading at either 160 µV rail blocks the packet and requires a clean return to rest. These settings serve only the local simulation.

Both versions discard repeats and out-of-order packets within a connection. The change also checks the session identifier and waits for rest after reconnecting. Each checklist row runs independently against both versions, leaving the live stream untouched.

| Input | Expected additional selections |
| --- | ---: |
| Traffic during a dropout | 0 |
| Packet from the old session after rest | 0 |
| Signal still high at reconnection | 0 |
| Clipped signal | 0 |
| Fresh burst after rest | 1 |

## Local checks

Serve the company directory over HTTP and open `project/`. The interface uses browser modules without a build step. From this project directory run `node --test repo/signal.test.mjs` to check the detector, session handling and all 14 threshold settings.
