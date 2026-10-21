/**
 * Picks a move to go with what the agent just said. Deliberately small and
 * conservative: a wrong gesture is worse than none. Covers English plus the
 * common Hindi and Malayalam words our agents say.
 */
const RULES: readonly { move: string; test: RegExp }[] = [
    { move: 'hello', test: /^(hi|hello|hey|good (morning|afternoon|evening)|welcome|namaste|namaskar(am)?|vanakkam)\b/i },
    { move: 'hello', test: /\b(bye|goodbye|see you|take care|have a (great|good|nice) day)\b/i },
    { move: 'happy', test: /\b(great news|congratulations|congrats|awesome|wonderful|fantastic|perfect|yay|woohoo)\b/i },
    { move: 'happy', test: /\b(thank you|thanks|dhanyavaad|shukriya|nanni)\b/i },
    { move: 'surprised', test: /^(oh wow|wow|whoa|oh!|really\?)/i },
    { move: 'think', test: /\b(let me (check|see|think|look)|one (moment|second|sec)|give me a (moment|second)|checking)\b/i },
    { move: 'shrug', test: /\b(i'?m not (sure|certain)|i don'?t know|no idea|hard to say)\b/i },
    { move: 'sad', test: /^(i'?m (so |really )?sorry|unfortunately|sadly)\b/i },
    { move: 'shake', test: /^(no\b(?![-\s]?(problem|worries))|nope\b|not really\b|nahi\b|illa\b)/i },
    { move: 'nod', test: /^(yes|yeah|yep|sure|absolutely|of course|exactly|correct|right|okay|ok|got it|haan|ji haan|athe)\b/i },
];

export function gestureFor(text: string): string | null {
    const t = text.trim();
    if (!t) return null;
    for (const r of RULES) if (r.test.test(t)) return r.move;
    return null;
}
