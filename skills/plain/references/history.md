# Plain history

## 2026-10-16: built in phase 1 of the skills redo

Adapted from mattpocock/skills `wait-what`, a three-line skill: "Wait, I don't understand where you've got to
here. Re-pitch that: give me a little bit of context, talk in ASD-STE100 Simplified Technical English, and use
the ubiquitous language from `GLOSSARY.md`." Its docs make two points kept here: the leading word "wait" names the
listener's state, so the model backs up and explains instead of clipping words (an instruction like "be concise"
produces fragments that are shorter and no clearer); and the skill stays short, because a model copies the length
of a skill rather than its request.

Two changes on purpose. Matt hides it from the model (`disable-model-invocation`), arguing only the user knows
when they stopped following; here the user never types skill names, so it loads from the plain words they use.
And the register is the RULES.md reply style, which already is a Simplified Technical English layer.

Evidence, one session on 2026-10-16: the user asked "what do you mean about this?", "what is the purpose of worth
it when?", "what is this?" and "i do not understand this" (twice in that form or close to it), and once replied
"i meant ..." after a reply answered the wrong reading of their question. Step 3 covers that last case.

## 2026-11-28: show the text before changing it

The weekly skills review for the week of 2026-11-01 counted 9 loads of plain. In one session, the user's
next message after a load asked for removed text to be put back ("no, put it back in", translated). The
re-explanation had changed text the user never approved. Step 4 makes the agent quote the exact old and new
text of a file or doc and wait for a yes, and say what came back and what stayed out when it restores text.
In chat, the agent does not wait; it says in one line what it left out.
