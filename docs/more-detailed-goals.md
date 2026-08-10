# Procedures program goals

## Requirements

### Structure

- There is a centralized "repository" which has all the procedures and as-runs in it. I'm agnostic as to how this should be set up.
  - RECOMMENDATIONS:
    - Use simple stuff. Plain text, SQLITE, JSON. Very very simple user auth.
- We have "procedures" and "as-runs"
- A "procedure" is made of "steps"
- A "step" is either an individual step to be done, or it is a link to a sub-procedure.
- An "as-run" is a specific realized instance of a procedure, recorded as operator(s) implement the procedure.
- An as-run has metadata associated with each step, such as
  - Its status (complete successfully/not yet attempted/in progress/maybe others)
  - Immutable signed timestamp associated with all step status changes
  - Optional annotations, which are also signed.
- There needs to be a user system for signing stuff.

### Modularity

- Procedures should be made of steps. Steps should be able to themselves call procedures.

Example:
```text
MAIN-PROCEDURE
1. Do something
2. @SUB-PROCEDURE
3. Do something else

SUB-PROCEDURE
1. Sub-procedure step 1
2. Sub-procedure step 2
```

This example would be reified into
```
MAIN-PROCEDURE
1. Do something
2. Execute @SUB-PROCEDURE
2.1. Sub-procedure step 1
2.2. Sub-procedure step 2
3. Do something else
```
### Versioning

- Procedures should have a version associated with them.
- Once a version is assigned, that version cannot be changed
  - I would do this with versions like "2.3.4". Reserve "0.X.Y" for drafts. Use semantic versioning-esque versioning.
- Procedures that call sub procedures can specify the precise version of the sub-procedure
  - I would make this syntax similar to pip specifiers:

```text
MAIN-PROCEDURE
1. @SUB-PROCEDURE@2.3.4     # Use this specific version
2. @SUB-PROCEDURE@latest    # Special version string "latest"
                            # Use the highest-versioned one in the repository
3. @SUB-PROCEDURE           # No string is treated as "latest"
4. @SUB-PROCEDURE>=2.0.0,<3.0.0     # Use the highest-versioned one that
                                    # matches both requirements
```

- There should be a procedure for yanking a procedure in the repository.
  - EX: "SUB-PROCEDURE@2.3.4 is declared yanked due to a critical error in "
- Something that would be nice: Make changelogs automatically/semi-automatically.
  - This is a historically difficult problem to do nicely.
  - Could instead just have a "show a diff from version A to version B" utility. That's easier.

### Annotations

- Users should add annotations, aka "red lines"
- These should be signed.
- SUGGESTION: Make this be plaintext/markdown.
  - Maybe a WYSIWYG editor, maybe not.
- Need to be able to upload arbitrary files with annotations. Photos, videos, etc.
- Multiple users should be able to modify an as run simultaneously

### Immutability

Most things should be immutable. By this, I don't mean that there should be security mechanisms to make it impossible to modify the underlying JSON

### Advanced features

All these things are good/important, but maybe not the first things to focus on

#### Parametrized steps/procedures

- Do stuff like this:

```text
procedure REBOOT-COMPUTER(name)
1. Log in to computer `$name`
2. Do `sudo shutdown -r now`
3. Wait for reboot to finish
4. Log in

procedure REBOOT-OPS-COMPUTERS
1. @REBOOT-COMPUTERS(name="ops-01")
2. @REBOOT-COMPUTERS(name="ops-02")
3. @REBOOT-COMPUTERS(name="ops-03")
```

#### Return values

- Allow a step to have the operator give an answer to something
- procedures consolidate these

```text
procedure CHECK-OFFLINE-SENSOR(name)
1. Physically go to sensor `$name`
2. Observe value -> observed_value
   RECORD {f"{name!r} value": observed_value}
# This would record JSON like {"'lab temperature (Celsius)'": "24.5"}

procedure CHECK-ENVIRONMENT-SENSORS
1. CHECK-OFFLINE-SENSOR("lab temperature (Celsius)") -> value
    RECORD entry
2. CHECK-OFFLINE-SENSOR("lab humidity (%)")
    RECORD entry

# In the as-run, there would be something like this:

~~~
"recorded": [
    {"'lab temperature (Celsius)'": "24.5"},
    {"'lab humidity (%)'": "60"},
]
~~~
```

- (All that syntax is awful. Don't use this syntax, but you get the idea.)
- In reality, all this stuff would actually be signed and timestamped. So it would include metadata "Value recorded by 'David Mayo' at 2026-08-08 01:23:45.678+00:00 on device 'lab-ipad-01'"