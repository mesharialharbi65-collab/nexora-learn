// Nexora Learn — which English course the English games use (chosen grade, shared with the other games)
import { UNITS as SG1 } from './sg1.js?v=6';
import { EN_GRADES } from './en-grades.js?v=6';
import { getSel, enCourseName } from './curriculum.js?v=6';
export const GRADE = getSel().grade;
export const UNITS = GRADE === 'm1' ? SG1 : EN_GRADES[GRADE];
export const COURSE_KEY = GRADE === 'm1' ? '' : '_' + GRADE;   // SuperGoal 1 keeps its old saved progress
export const COURSE_NAME = enCourseName(GRADE);
