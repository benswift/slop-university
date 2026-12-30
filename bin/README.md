# Running slopu

## Publishing by hand

To publish one document by hand, generate it with `--land`, look at the PDF,
then land it:

```sh
bin/slopu --land from-preset paper <steering prompt>
bin/slopu land --list      # what is staged, with the run ids
bin/slopu land <run-id>
```

## Providers and models

Switch the provider and model without changing the workflow:

```sh
bin/slopu --profile codex-sub from-preset strategy <steering prompt>
bin/slopu --profile openrouter --model "provider/model:free" publish
```

Profiles are defined in `~/.config/agent-run/profiles.toml`, and credentials
stay in each CLI or in the untracked mise environment. `--model` overrides the
profile's default. With the default `claude-sub` profile, `publish` uses Sonnet;
the other profiles keep their own default.

## Theses

`bin/slopu thesis [steering]` starts a doctoral thesis, for when there are a lot
of tokens to spend. It runs in a generator slot named `thesis`, on a stronger
model and with no time limit, and slot 1 doesn't run again until it finishes.
The lander then lands the candidate like any other. `bin/slopu --slot N thesis`
starts another one beside it. Start at the beginning of a fresh session window
and run no more than two at once, because it's the subscription's session limit
that ends a thesis run early.
