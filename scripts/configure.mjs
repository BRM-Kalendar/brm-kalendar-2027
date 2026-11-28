import fs from 'node:fs';
import {execSync} from 'node:child_process';
let remote=process.env.REPOSITORY_URL||execSync('git remote get-url origin',{encoding:'utf8'}).trim();
let m=remote.match(/github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i);if(!m)throw Error('GitHub repository not recognized: '+remote);
const url=`https://raw.githubusercontent.com/${m[1]}/${m[2]}/calendar-data/calendar.json`;
for(const dir of ['standard','pro'])fs.writeFileSync(`${dir}/feed-config.js`,`window.BRM_FEED_URL=${JSON.stringify(url)};\n`);
console.log('Shared calendar:',url);
