export const WORKFLOW_KEYS={appointments:"petcare-demo-appointments",adoptions:"petcare-adoption-applications",orders:"petcare-demo-orders",vaccinations:"petcare-demo-vaccinations"};
export function readRecords(key){try{const value=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value:[]}catch{return []}}
export function writeRecords(key,records){localStorage.setItem(key,JSON.stringify(records));return records}
export function updateRecord(key,id,patch){const next=readRecords(key).map(item=>item.id===id?{...item,...patch,updatedAt:new Date().toISOString()}:item);writeRecords(key,next);return next}
export function createRecord(key,record){const next=[record,...readRecords(key)];writeRecords(key,next);return next}
export function formatDate(value){if(!value)return "Not scheduled";try{return new Date(value+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}catch{return value}}
