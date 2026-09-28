import { writeFileSync } from "node:fs";
import type { CuratedPaper, CuratedQuestion } from "./types";

const passage1 = `(1) Too many parents these days can't say no. As a result, they find themselves raising 'children' who respond greedily to the advertisements aimed right at them. Even getting what they want doesn't satisfy some kids; they only want more. Now, a growing number of psychologists, educators and parents think it's time to stop the madness and start teaching kids about what's really important : values like hard work, contentment, honesty and compassion. The struggle to set limits has never been tougher — and the stakes have never been higher. One recent study of adults who were overindulged as children, paints a discouraging picture of their future : when given too much too soon, they grow up to be adults who have difficulty coping with life's disappointments. They also have a distorted sense of entitlement that gets in the way of success in the work place and in relationships.
(2) Psychologists say that parents who over indulge their kids, set them up to be more vulnerable to future anxiety and depression. Today's parents themselves raised on values of thrift and self-sacrifice, grew up in a culture where 'no' was a household word. Today's kids want much more, partly because there is so much more to want. The oldest members of this generation were born in the late 1980s, just as PCs and video games were making their assault on the family room. They think of MP3 players and flat screen TVs as essential utilities, and they have developed strategies to get them. One survey of teenagers found that when they crave for something new; most expect to ask nine times before their parents give in. By every measure, parents are shelling out record amounts. In the heat of this buying blitz, even parents who desperately need to say no find themselves reaching for their credit cards.
(3) What parents need to find, is a balance between the advantages of an affluent society and the critical life lessons that come from waiting, saving and working hard to achieve goals. That search for balance has to start early. Children need limits on their behavior because they feel better and more secure when they live within a secured structure.
(4) Older children learn self-control by watching how others, especially parents act. Learning how to overcome challenges is essential to becoming a successful adult. Few parents ask kids to do chores. They think their kids are already overburdened by social and academic pressures. Every individual can be of service to others, and life has meaning beyond one's own immediate happiness. That means parents eager to teach values have to take a long, hard look at their own :`;

const passage2 = `(1) Ratan, a global brand in Dairy products, works on a business model popularly known as, 'The Ratan Model'. This model aims to provide value for money to the customers and protect the interests of farmers simultaneously.
(2) The Ratan Model is a three-tiered structure that is implemented in its Dairy production : Firstly, Ratan acts as a direct link between milk producers and consumers that removes the middlemen. Secondly, farmers (milk producers) control procurement, processing and marketing. Thirdly, it is a professionally managed organization.
(3) One can understand the Ratan Model better by taking cognizance of 'Ratan's Target Audience', where it has targeted the mass market of India with no premium offerings and works on providing the best quality products at affordable prices.
(4) So Ratan formulates its pricing policy on the low cost price strategy which has attracted a lot of customers in the past and it continues to do so.
(5) Another stance used by Ratan's Target Audience is based on customer-wise targeting and industry wise targeting. This strategy divides the target audience on the following two bases :
(7) Industry Based Target Audience : Ratan has segmented milk for various industries such as ice-cream manufacturers, restaurants, coffee shops, and many similar industries. Further, it has segmented butter, ghee and cheese for bakeries, snack retailers, confectioneries, and many more.
(8) The target audience study tells us that Ratan has a strong presence in both Business to Business and Business-to-Customers.
(9) Ratan's marketing campaigns and strategies are implemented in a very attractive way. For example, the story of the 'Ratan Girl' is a popular 'ad' icon. It is a hand drawn cartoon of a young girl.`;

const q = (text: string, extra: Partial<CuratedQuestion> = {}): CuratedQuestion => ({
  chapterId: "eng-reading-skills",
  type: "short_answer",
  difficulty: "easy",
  marks: 1,
  text,
  ...extra,
});

const questions: CuratedQuestion[] = [
  // Q1 — Passage 1 (parents & overindulgence). Answer any 8 of the 9.
  q("(1) What is challenging for today's parents ?", { passage: passage1 }),
  q("(2) What will be the consequence of over indulging children ?", { passage: passage1 }),
  q("(3) Why do parents get caught in the buying blitz ?", { passage: passage1 }),
  q("(4) How do children learn critical life lessons ?", { passage: passage1 }),
  q("(5) What is the impact of advertisements on children ?", { passage: passage1 }),
  q("(6) Why do children need limits on their behaviour ?", { passage: passage1 }),
  q("(7) How do older children learn self-control ?", { passage: passage1 }),
  q("(8) Find a word in the passage which means 'research'. (Paragraph 2)", { passage: passage1 }),
  q("(9) Find a word in the passage which means 'wealthy'. (Paragraph 3)", { passage: passage1 }),

  // Q2 — Passage 2 (The Ratan Model). Answer any 6 of the 7. (iv) references a
  // table that is not recoverable from the scan, so it is omitted.
  q("(i) What does 'The Ratan Model' aim at ?", { passage: passage2 }),
  q("(ii) In dairy production how many tiers are there ?", { passage: passage2 }),
  q("(iii) 'Ratan acts as a direct link ............. Explain.", { passage: passage2 }),
  q("(v) Name the two basis on which Ratan divides the target audience.", { passage: passage2 }),
  q("(vi) In which two spheres does Ratan have a strong presence ?", { passage: passage2 }),
  q("(vii) Which is the most loved ad icon of Ratan ?", { passage: passage2 }),

  // Q3 — Writing: letter of acceptance (50 words).
  {
    chapterId: "eng-writing-skills",
    type: "short_answer",
    difficulty: "easy",
    marks: 3,
    text: "You are Narendra, living in Bharatpur. Your cousin, from the same city, has opened a beautiful Resort 'Serenity'. He has extended an invite to you to spend a weekend there. Draft a letter of acceptance in not more than 50 words mentioning the date of arrival, duration of stay and meal preference.",
  },

  // Q4 — Writing: letter of application / report (Attempt any one from A and B).
  {
    chapterId: "eng-writing-skills",
    type: "long_answer",
    difficulty: "medium",
    marks: 5,
    text: "Attempt any one from A and B given below.\nA) SITUATION VACANT: GLENDALE PUBLIC SCHOOL, Ghaziabad requires a qualified and experienced Dance teacher. The candidate must be a graduate and skilled in both classical and contemporary forms. Minimum 5 years experience preferred. Mention additional skills, interests and achievements. You are Vasundhara / Vansh. Write a letter of application to the Principal along with a detailed bio-data for the above mentioned post in 120-150 words. Invent necessary details.\nOR\n(B) The Art and Craft Department of Shalimar School organized an exhibition cum sale of the items prepared by students from classes sixth to tenth. Mr. Shaumik Das, famous artist, inaugurated the exhibition. Items from the department of Art, Sculpture, Paper Technology and Pottery were on display. Mention details of the items on display and the views of the visitors. Write a report in 150-200 words for the local newspaper. You are Naveen/Nita, President — Art and Craft Club.",
  },

  // Q5 — Literature: answer any five of six, within 40 words each (2 marks).
  {
    chapterId: "eng-rattrap",
    type: "short_answer",
    difficulty: "medium",
    marks: 2,
    text: "What made the Peddler accept Edla's invitation ?",
  },
  {
    chapterId: "eng-indigo",
    type: "short_answer",
    difficulty: "medium",
    marks: 2,
    text: "How did the settlement of 25% refund to the farmers change the plight of the peasants ? (Indigo)",
  },
  {
    chapterId: "eng-aunt-jennifer",
    type: "short_answer",
    difficulty: "medium",
    marks: 2,
    text: "Aunt Jennifer deserves our sympathy ? Elaborate.",
  },
  {
    chapterId: "eng-thing-beauty",
    type: "short_answer",
    difficulty: "medium",
    marks: 2,
    text: "How can the 'mighty dead' be described as 'a thing of beauty' ? Explain.",
  },
  {
    chapterId: "vistas-face-of-it",
    type: "short_answer",
    difficulty: "medium",
    marks: 2,
    text: "How does Mr. Lamb overcome his feelings of loneliness ?",
  },

  // Q6 — Literature: answer any two, 120-150 words each (4 marks).
  {
    chapterId: "eng-thing-beauty",
    type: "long_answer",
    difficulty: "hard",
    marks: 4,
    text: "How do things of beauty have a lasting impact on us ? (A Thing of Beauty)",
  },
  {
    chapterId: "eng-indigo",
    type: "long_answer",
    difficulty: "hard",
    marks: 4,
    text: "What were Gandhi's concerns regarding the upliftment of the people of Champaran ? How did he address them ?",
  },
];

const paper: CuratedPaper = {
  subjectId: "english-core",
  source: {
    exam: "2022-Eng_Core/Eng_Core",
    year: 2022,
    set: "1-1-3",
    fileName: "1-1-3 English Core.pdf",
  },
  status: "ready",
  questions,
};

writeFileSync(
  "D:/Workspace/pyq/curated/english-core-2022-Eng_Core-1-1-3-English-Core.json",
  JSON.stringify(paper, null, 2) + "\n"
);
console.log("hand-curated 2022-1-1-3:", questions.length, "questions");