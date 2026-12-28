// NHR - Nahid Hasan Rayan
// tour.ts: the demo, one scene after the other: where each one is, what it does, what to tell the room and what to ask the caddy
import type { Command, Tab, View } from "./dialog";

// NHR: what a scene does when it opens, beyond going to its page
export type Act = "walk" | "still" | "pinpoint" | "rain" | "thunder" | "lobby" | "board" | "competition" | "score" | "listen" | "none";

// NHR: one scene; every scene first puts the app back in order, so they can be shown in any order and as often as needed
export interface Scene {
  id: string;
  title: string;
  // NHR: the first scene of a part of the demo names that part, for the list
  part?: string;
  // NHR: for the room: one or two plain sentences
  show: string;
  // NHR: for the microphone, or the same thing by tapping when the room is too loud
  ask?: string;
  tab: Tab;
  view?: View;
  hole?: number;
  act: Act;
  // NHR: asked in the presenter's place, by the button on the bar
  command?: Command;
  button?: string;
}

// NHR: the scenes in order
export const SCENES: readonly Scene[] = [
  { id: "start", part: "On the course", title: "Meet Mango", show: "Bukit Jalil, hole 1. Nine holes are already on the card. The position is simulated, and everything else is the real app.", tab: "play", view: "hole", hole: 1, act: "still", ask: "introduce yourself", command: { do: "story", id: "intro" }, button: "Introduce yourself" },
  { id: "walk", title: "Distances that admit doubt", show: "We are walking to the green. The number falls with every step, and the plus or minus says how sure it is.", tab: "play", view: "hole", hole: 1, act: "walk", ask: "how far", command: { do: "distance" }, button: "How far?" },
  { id: "pin", title: "A precise position", show: "One tap throws the old readings away and takes fresh ones. The circle on the map shrinks as they agree.", tab: "play", view: "hole", hole: 1, act: "pinpoint", ask: "refresh the GPS", command: { do: "pinpoint" }, button: "Do it again" },
  { id: "club", title: "The caddy's call", show: "It tries every club and aim on the real map and picks the one that costs the fewest strokes. Then ask why.", tab: "play", view: "hole", hole: 1, act: "still", ask: "what club, and then: why", command: { do: "club" }, button: "What club?" },
  { id: "hazard", title: "Water ahead", show: "This hole has water. The risk comes from this golfer's own spread, not from an average player.", tab: "play", view: "hole", hole: 2, act: "still", ask: "any hazards", command: { do: "hazards" }, button: "Any hazards?" },
  { id: "talk", part: "By voice", title: "Talk to Mango", show: "It listens, answers and speaks on the phone, with no internet. Ask anything about golf.", tab: "play", view: "hole", hole: 1, act: "listen", ask: "how do I stop slicing", command: { do: "help" }, button: "What can I say?" },
  { id: "score", title: "Score by voice", show: "Say your score and it is stored, read back and shared with the group. Say undo to take it back.", tab: "play", view: "scorecard", hole: 1, act: "none", ask: "I made a four", command: { do: "score", playerId: "p1", name: "You", strokes: 4, hole: 1 }, button: "Score a four" },
  { id: "weather", part: "Staying safe", title: "Rain and heat ahead", show: "It reads the forecast for the course and warns before the weather arrives. This forecast is simulated.", tab: "play", view: "hole", hole: 1, act: "rain", ask: "what's the weather", command: { do: "weather", when: "now" }, button: "What's the weather?" },
  { id: "thunder", title: "It hears thunder", show: "The microphone knows thunder and the club's siren by their sound. It asks, and stops play if nobody answers.", tab: "play", view: "hole", hole: 1, act: "thunder", ask: "all good" },
  { id: "lab", part: "Getting better", title: "Digital twin: Shot Lab", show: "The twin of this golfer's swing. Change the face, the path or the wind, and the ball flies by real physics.", tab: "improve", view: "lab", act: "none", ask: "open the shot lab" },
  { id: "rehearse", title: "Rehearse the hole", show: "Play the real hole before the round. Choose a way, hit it, and see what every shot cost.", tab: "improve", view: "plan", act: "none", ask: "rehearse this hole" },
  { id: "bag", title: "A bag that learns", show: "260 logged shots. Every club teaches the others, and the bars show how sure the twin is.", tab: "improve", view: "bag", act: "none", ask: "how far do I hit my 7-iron", command: { do: "myClub", club: "7-iron" }, button: "My 7-iron" },
  { id: "lobby", part: "Playing together", title: "The lobby", show: "Groups that are out, and groups looking for a player. Open your own, and golfers ask to join within seconds.", tab: "play", view: "hole", hole: 1, act: "lobby", ask: "is any group looking for a player" },
  { id: "leaders", title: "Leaders and tokens", show: "Everyone's card on every phone, with the lead and the tokens worked out as scores arrive.", tab: "play", view: "scorecard", hole: 1, act: "board", ask: "who is winning", command: { do: "leaders" }, button: "Who is winning?" },
  { id: "rules", part: "Fair play", title: "Inside the Rules", show: "Competition is on. Ask for a club and it refuses, because Rule 4.3a allows distances and no advice.", tab: "play", view: "hole", hole: 1, act: "competition", ask: "what club", command: { do: "club" }, button: "What club?" },
  { id: "end", title: "That was MyCaddy", show: "Finish, and your own round, history and settings come back as they were.", tab: "play", view: "hole", hole: 1, act: "still", ask: "what makes this app different", command: { do: "story", id: "different" }, button: "What makes it different?" },
];

// NHR: the next scene in a direction, never past either end
export const stepTo = (at: number, by: 1 | -1): number => Math.max(0, Math.min(SCENES.length - 1, at + by));
