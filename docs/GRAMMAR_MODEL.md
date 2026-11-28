# Grammar model

Passé composé is the parent domain. Its groups and stored atomic skill IDs are:

| Group | Atomic IDs |
| --- | --- |
| Auxiliary selection | avoir, etre, transitivity |
| Participles | irregular |
| Agreement with subject | subject |
| Agreement with direct object | preceding |
| Reflexive agreement | reflexive, following, indirect, reflexivePreceding |

A reflexive pronoun acting as COD agrees with the subject it refers to, as in *Elles se sont lavées*. An indirect reflexive pronoun yields *Elles se sont parlé*. A following direct object yields *Elles se sont lavé les mains*. A preceding COD yields *Les mains qu’elles se sont lavées*. The test suite covers these contrasts alongside avoir/être changes, participle forms and accents.

New grammar domains can register independent skill IDs, template families and contrasts. Preserve existing IDs so persisted history remains interpretable. Coverage for regular participle generation and combined rules will expand with the next slice.
