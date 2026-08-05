# tests/

Standalone visual studies. One folder per thing being decided, each holding an
`index.html` that opens straight off the filesystem — no dev server, no build,
no network. Assets are inlined, so a folder stays openable long after the branch
that produced it is gone.

These are for looking at, not for shipping: nothing here is imported by the app.
Once a decision is made, the chosen treatment moves into `components/` and the
folder can stay as the record of what was rejected and why.

| folder | question it answers |
| --- | --- |
| `partner-node-styles/` | how the partner logo disc in the orbit should look — ten treatments, real logos, on the real page ground |

Open by double-clicking `index.html`, or:

```bash
start tests/partner-node-styles/index.html
```
