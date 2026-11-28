# Learning engine

An attempt records timestamp, selected construction, vocabulary, raw answer, correctness, error classification, modality, hint use, response duration and whether the example was unseen. A choice item and a typed item using the same sentence share an example ID.

Mastery uses up to eight recent attempts. A wrong response contributes zero, a correct hinted response contributes 0.4, and independent correctness contributes 0.85. A previously unseen example adds 0.10. Suitable typed responses add at most 0.05 for speed, normalized by estimated reading time, answer length and response format. Independent success on distinct production examples unlocks the upper mastery range.

Review intervals after consecutive independent correct answers are one, three, seven, fourteen and thirty days. A miss or hinted answer resets the review to due. Later attempts after a delay are represented in the history through timestamps. Explicit delayed-retention analytics are planned.

Daily ranking combines due and weak skills, new examples, difficulty, vocabulary review and preferred contexts. An incorrect answer boosts the target skill and related contrasts. Repeated sentences are excluded when fresh candidates remain. Focus mode limits candidates to a construction. Mixed mode targets whole-sentence production and suppresses hints. Vocabulary estimates are provisional until dedicated recall items measure production directly.
