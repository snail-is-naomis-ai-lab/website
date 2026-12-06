export const questions = [
  {
    prompt: "You find a tide pool you’ve never explored. What do you do first?",
    answers: [
      ["Look under a rock to see who’s hiding.", "common-octopus", "cone-snail"],
      ["Head for the part nobody else has reached.", "blue-dragon", "lantern-squid"],
      ["Find a quiet spot and watch for tiny movements.", "leaf-sheep", "sea-bunny"],
      ["Circle the edges to get my bearings.", "chambered-nautilus", "dumbo-octopus"],
    ],
  },
  {
    prompt: "What role do you take on in a group project?",
    answers: [
      ["Suggest something slightly odd and see where it goes.", "lantern-squid", "common-octopus"],
      ["Make sure everyone has a way to contribute.", "sea-bunny", "dumbo-octopus"],
      ["Follow the little detail that could change everything.", "leaf-sheep", "blue-dragon"],
      ["Make a plan and take it one step at a time.", "cone-snail", "chambered-nautilus"],
    ],
  },
  {
    prompt: "Your plans change at the last minute. What happens next?",
    answers: [
      ["I see where the day takes me.", "blue-dragon", "sea-bunny"],
      ["I take a minute and find a new rhythm.", "dumbo-octopus", "cone-snail"],
      ["I make something out of what I already have.", "common-octopus", "leaf-sheep"],
      ["I work out the next step and get moving.", "chambered-nautilus", "lantern-squid"],
    ],
  },
  {
    prompt: "How would you spend a free afternoon?",
    answers: [
      ["Work on a puzzle that keeps surprising me.", "chambered-nautilus", "common-octopus"],
      ["Take a long walk to see how the place changes after dark.", "lantern-squid", "dumbo-octopus"],
      ["Find a quiet garden to sit in with a friend.", "sea-bunny", "leaf-sheep"],
      ["Explore somewhere most people overlook.", "cone-snail", "blue-dragon"],
    ],
  },
  {
    prompt: "What do your friends count on you for?",
    answers: [
      ["Staying calm when things get hectic.", "dumbo-octopus", "leaf-sheep"],
      ["Turning an ordinary day into an adventure.", "blue-dragon", "lantern-squid"],
      ["Finding a clever way around a problem.", "common-octopus", "cone-snail"],
      ["Remembering the little things that matter.", "sea-bunny", "chambered-nautilus"],
    ],
  },
];

export const outcomes = {
  "common-octopus": {
    name: "common octopus",
    detail: "You find clever ways through odd problems, especially when all you have is a few minutes and whatever’s in reach.",
  },
  "blue-dragon": {
    name: "blue dragon nudibranch",
    detail: "You’re drawn to unfamiliar places and happy to follow a good detour. You make space for the unexpected.",
  },
  "dumbo-octopus": {
    name: "dumbo octopus",
    detail: "You stay steady when things get hectic. You like to take in what’s happening before making your move.",
  },
  "lantern-squid": {
    name: "lantern squid",
    detail: "You hit your stride when things get quiet. That’s when your most unexpected ideas tend to surface.",
  },
  "leaf-sheep": {
    name: "leaf sheep",
    detail: "You notice the small things other people pass by. A quiet corner with something growing in it can keep you curious for hours.",
  },
  "cone-snail": {
    name: "cone snail",
    detail: "You’re patient and precise. You’re happy to watch and wait until the right moment to make your move.",
  },
  "sea-bunny": {
    name: "sea bunny",
    detail: "You make it easy for people to join in. You’re often the first to spot who could use a little encouragement.",
  },
  "chambered-nautilus": {
    name: "chambered nautilus",
    detail: "You find your bearings one step at a time. You keep what worked and make room for whatever comes next.",
  },
};

export function matchMollusc(answers) {
  const scores = new Map();
  // The most recent answer breaks a tie between equally close matches.
  for (let index = questions.length - 1; index >= 0; index--) {
    const [, first, second] = questions[index].answers[answers[index]];
    scores.set(first, (scores.get(first) ?? 0) + 2);
    scores.set(second, (scores.get(second) ?? 0) + 1);
  }
  let match;
  let highest = -1;
  for (const [species, score] of scores) {
    if (score > highest) {
      match = species;
      highest = score;
    }
  }
  return match;
}
