// Public OpenStreetMap geometry with fictional timestamps; no personal activity data.
import fs from 'node:fs/promises';
import {Encoder, Profile} from '@garmin/fitsdk';
const data=JSON.parse(await fs.readFile(new URL('../src/data/olympic-forest.json',import.meta.url),'utf8'));
const start=Date.parse('2026-09-10T00:00:00Z');
let elapsed=0;
const points=data.full.map(([lon,lat],i)=>{
  if(i){const previous=data.full[i-1];elapsed+=Math.hypot((lon-previous[0])*85200,(lat-previous[1])*111195)/2.8;}
  return {lat,lon,time:new Date(start+Math.round(elapsed)*1000)};
});
const folder=new URL('../public/samples/',import.meta.url);
const gpx=`<?xml version="1.0"?><gpx version="1.1" creator="Run and Claim public example" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Olympic Forest Park - South and North</name><trkseg>${points.map(p=>`<trkpt lat="${p.lat}" lon="${p.lon}"><time>${p.time.toISOString()}</time></trkpt>`).join('')}</trkseg></trk></gpx>`;
await fs.writeFile(new URL('forest-loop.gpx',folder),gpx);
const tcx=`<?xml version="1.0"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Running"><Id>${points[0].time.toISOString()}</Id><Lap StartTime="${points[0].time.toISOString()}"><Track>${points.map(p=>`<Trackpoint><Time>${p.time.toISOString()}</Time><Position><LatitudeDegrees>${p.lat}</LatitudeDegrees><LongitudeDegrees>${p.lon}</LongitudeDegrees></Position></Trackpoint>`).join('')}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`;
await fs.writeFile(new URL('forest-loop.tcx',folder),tcx);
const encoder=new Encoder();
encoder.onMesg(Profile.MesgNum.FILE_ID,{type:'activity',manufacturer:'development',product:1,timeCreated:points[0].time});
for(const p of points)encoder.onMesg(Profile.MesgNum.RECORD,{timestamp:p.time,positionLat:Math.round(p.lat*2147483648/180),positionLong:Math.round(p.lon*2147483648/180)});
encoder.onMesg(Profile.MesgNum.SESSION,{sport:'running',startTime:points[0].time,timestamp:points.at(-1).time});
await fs.writeFile(new URL('forest-loop.fit',folder),encoder.close());
