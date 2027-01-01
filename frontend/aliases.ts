export const aliases = [
  'Random Programmer',
  'PO of Doom',
  'Scrum Lord',
  'Captain Backlog',
  'The Merge Conflictor',
  'Sir Ships-a-Lot',
  'Duke of DevOps',
  'Pixel Pusher',
  'Works On My Machine',
  'Friday Deployer',
  'Tab Hoarder',
  'Senior Googler',
  'Coffee-Driven Dev',
  '404 Name Not Found',
  'Rubber Duck Whisperer',
  'Legacy Code Survivor',
];

// Never repeats the current alias, so every roll visibly changes it.
export function randomAlias(current?: string) {
  const others = aliases.filter((alias) => alias !== current);
  return others[Math.floor(Math.random() * others.length)];
}
