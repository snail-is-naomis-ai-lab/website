import { matchMollusc, outcomes, questions } from "./quiz-content.js";
import { createResultViewer } from "./result-model.js";

const step = document.querySelector("#quiz-step");
const form = document.querySelector("#quiz-form");
const progressText = document.querySelector("#quiz-progress-text");
const progress = document.querySelector("#quiz-progress");
const prompt = document.querySelector("#quiz-question");
const choices = document.querySelector("#quiz-choices");
const next = document.querySelector("#quiz-next");
const back = document.querySelector("#quiz-back");
const result = document.querySelector("#quiz-result");
const resultTitle = document.querySelector("#quiz-match");
const resultDetail = document.querySelector("#quiz-detail");
const canvas = document.querySelector("#quiz-specimen");

const answers = [];
let question = 0;
let viewer;

function showQuestion(focus) {
  const current = questions[question];
  progressText.textContent = `Question ${question + 1} of ${questions.length}`;
  progress.max = questions.length;
  progress.value = question + 1;
  prompt.textContent = current.prompt;
  choices.replaceChildren(...current.answers.map(([text], index) => {
    const label = document.createElement("label");
    label.className = "quiz-choice";
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "answer";
    input.value = index;
    input.checked = index === answers[question];
    input.required = true;
    const caption = document.createElement("span");
    caption.textContent = text;
    label.append(input, caption);
    return label;
  }));
  back.hidden = question === 0;
  next.disabled = answers[question] === undefined;
  next.textContent = question === questions.length - 1 ? "See my match" : "Next question";
  if (focus) prompt.focus();
}

function showResult() {
  const species = matchMollusc(answers);
  const { name, detail } = outcomes[species];
  resultTitle.textContent = `You’re a ${name}.`;
  resultDetail.textContent = detail;
  step.hidden = true;
  result.hidden = false;
  try {
    if (viewer === undefined) viewer = createResultViewer(canvas);
    viewer?.show(species);
  } catch {
    viewer?.hide();
    viewer = null;
  }
  resultTitle.focus();
}

form.addEventListener("change", (event) => {
  answers[question] = Number(event.target.value);
  next.disabled = false;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const selected = new FormData(form).get("answer");
  if (selected === null) return;
  answers[question] = Number(selected);
  if (question === questions.length - 1) {
    showResult();
    return;
  }
  question++;
  showQuestion(true);
});

back.addEventListener("click", () => {
  if (question === 0) return;
  question--;
  showQuestion(true);
});

document.querySelector("#quiz-replay").addEventListener("click", () => {
  answers.length = 0;
  question = 0;
  viewer?.hide();
  result.hidden = true;
  step.hidden = false;
  showQuestion(true);
});

showQuestion(false);
step.hidden = false;
