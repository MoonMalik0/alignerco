// Finds an installed Chrome or Edge and opens it without a window. Used for the still pictures and the tests.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const places = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].filter(Boolean);

export const launch = (args = []) => {
  const executablePath = places.find(p => fs.existsSync(p));
  if (!executablePath) throw new Error('Chrome was not found. Set the CHROME environment variable to its path.');
  return puppeteer.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files', '--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist', ...args] });
};
