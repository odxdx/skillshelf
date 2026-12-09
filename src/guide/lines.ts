/**
 * What Dewey, the walking bookcase, says. One line per click, in order, then around again.
 * English and Egyptian Arabic, mixed. Edit freely: everything is local, nothing is generated.
 */
export type Line = { text: string; lang: 'en' | 'ar-EG' }

const en = (text: string): Line => ({ text, lang: 'en' })
const ar = (text: string): Line => ({ text, lang: 'ar-EG' })

/** said on the first hover or click of a visit */
export const HELLO = en('Hi, I’m Dewey. I’m a bookcase. I file skills so you don’t have to.')

export const LINES: Line[] = [
  en('Every skill here has one job. Except me. I have all the jobs.'),
  ar('قولّي عايز Claude يعمل إيه، وأنا أدوّرلك على الرف.'),
  en('Tell me the job in plain words. I speak plain. I’m furniture.'),
  ar('الكتاب ده؟ لأ، ده مش للبيع. ده للـ install.'),
  en('I organized these skills alphabetically. Then by vibes. Vibes won.'),
  ar('في سكيلز على GitHub أكتر من الكتب اللي عندي. وده بيوجعني.'),
  en('Read a SKILL.md before you install it. I read all of them. Twice. I have no social life.'),
  ar('مالقيتش السكيل اللي إنت عايزها؟ اكتبها بنفسك، وأنا أحطها على الرف.'),
  en('Yes, that book is sticking out. It’s on purpose. Probably.'),
  ar('براحة على الرف يا باشا، ده خشب مش ألومنيوم.'),
  en('Most stars first. I don’t judge. The stars do.'),
  ar('أنا مش ذكاء اصطناعي، أنا دولاب. بس دولاب فاهم.'),
  en('Copy the install command. I’ll wait. I’m very good at standing still.'),
]
