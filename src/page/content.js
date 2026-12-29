// Words that show their own problem. Per letter: [x, y, turn, size], x and y in em. `split` cuts the word along its bite.
export const WORDS = [
  { id: 'spacing', word: 'Spacing', who: 'Lakeisha Eleby', what: 'Spacing', letters: [[0, 0, 0, 1], [0.05, 0, -2, 1], [0.24, 0, 3, 1], [0.3, 0, 0, 1], [0.5, 0, -3, 1], [0.56, 0, 0, 1], [0.76, 0, 2, 1]] },
  { id: 'crowding', word: 'Crowding', who: 'Letesia Pool', what: 'Crowding', letters: [[0, 0, -5, 1], [-0.09, 0.05, 7, 1], [-0.17, -0.04, -9, 1], [-0.31, 0.04, 6, 1], [-0.46, -0.05, -7, 1], [-0.55, 0.04, 8, 1], [-0.6, -0.03, -8, 1], [-0.7, 0.03, 6, 1]] },
  { id: 'overbite', word: 'Overbite', who: 'Alexander Kiessling', what: 'Crowding and Overbite', split: true },
  { id: 'protruding', word: 'Protruding', who: 'Teresa Murtha', what: 'Protruding Teeth', letters: [[0, 0, 0, 1], [0, 0, 0, 1], [0.01, 0, 0, 1.06], [0.05, 0.02, -2, 1.24], [0.12, 0.04, -3, 1.42], [0.2, 0.04, 3, 1.42], [0.27, 0.02, 2, 1.24], [0.3, 0, 0, 1.06], [0.31, 0, 0, 1], [0.31, 0, 0, 1]] },
  { id: 'crooked', word: 'Crooked', who: 'Samuel', what: 'Crooked Teeth', letters: [[0, 0.02, -12, 1], [0.03, -0.03, 14, 1], [0.03, 0.05, -10, 1], [0.03, -0.05, 9, 1], [0.05, 0.04, 16, 1], [0.08, -0.02, -14, 1], [0.08, 0.05, 11, 1]] },
];
export const FAQ = [
  ['How much does treatment cost in total, and are there any hidden fees?', 'US pricing starts at $695 for All-Day aligners and $895 for NightOnly aligners. Your treatment price covers your personalized aligners and treatment plan, with applicable included items clearly shown at checkout. There are no hidden fees.'],
  ['How do I know that I am a good candidate?', 'Clear aligners suit mild to moderate cases. Take the free assessment first. A US-licensed dentist or orthodontist then reviews your case before any treatment starts.'],
  ['Who oversees my treatment?', 'Your treatment plan is reviewed by a US-licensed dentist or orthodontist.'],
  ['How long will my treatment take?', 'All-Day treatment takes around 4–6 months. NightOnly typically takes 6–8 months. Your own plan may differ.'],
  ['What is your refund policy if I’m not a candidate or change my mind?', 'If our dental team finds you’re not a suitable candidate, you’ll receive a refund, subject to applicable transaction fees. If you change your mind, orders can generally be cancelled within 5 days.'],
];
