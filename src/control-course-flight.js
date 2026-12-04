import {createHeliSession} from './heli/heli-session.js';
import {HOME_COURSE} from './heli/heli-jobs.js';
import {groundFromCourse} from './heli/heli-ground.js';
import {LESSON_ORDER} from './heli/heli-lessons.js';

const lessonId = step => step?.slice('heli-'.length);

export function startFlightPractice(course) {
  if (!course.startHeliVisit({courseId: HOME_COURSE, seed: 1989}))
    throw new Error('The practice helicopter needs its home pad.');
  const world = {course: course.course, ground: groundFromCourse(course.course)};
  return createHeliSession({enabled: true, controlPractice: true, mode: 'assisted',
    profile: {credits: 0}, loadCourse: () => world});
}

export function prepareFlightPracticeStep(course) {
  const id = lessonId(course.stepId);
  if (LESSON_ORDER.includes(id) || id === 'pour') {
    course.flight.practiceAtHome(id);
  } else if (id === 'autopilot' && course.flight.autopilotOn) {
    course.flight.pressAutopilot();
  }
  course.flightHeading = course.flight.view().heli?.heading;
}

export function observeFlightPracticeEvents(course, events) {
  if (course.complete) return;
  const id = lessonId(course.stepId);
  if (events.some(event => event.type === 'crashed') && !LESSON_ORDER.includes(id)) {
    course.flight.practiceAtHome(id);
    course.flightHeading = course.flight.view().heli.heading;
    return;
  }
  if (events.some(event => event.type === 'lessonPassed' && event.lesson === id) ||
      id === 'pour' && events.some(event => event.type === 'pourStart') ||
      id === 'autopilot' && events.some(event => event.type === 'autopilotOn'))
    course.advanceStep(course.stepId);
}

export function stepFlightPractice(course, controls) {
  const events = course.flight.step(controls);
  const heli = course.flight.view().heli;
  if (!heli || heli.onGround || course.flight.phase !== 'flying') return events;
  if (course.stepId === 'heli-tilt' && controls.pitch > .1 && heli.pitch > .045) {
    course.advanceStep('heli-tilt');
  } else if (course.stepId === 'heli-yaw') {
    const difference = heli.heading - course.flightHeading;
    if (controls.yaw > .1 && Math.abs(Math.atan2(Math.sin(difference), Math.cos(difference))) >= .12)
      course.advanceStep('heli-yaw');
  }
  return events;
}
