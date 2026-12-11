export interface Exercise {
	stem: string;
	answer: string | number;
	lesson: string;
	options?: readonly string[];
	check?: string;
}

function number(stem: string, answer: number, check: string, lesson: string): Exercise {
	return { stem, answer, check: 'x => ' + check, lesson };
}

export function mathExercise(skill: string, index: number): Exercise | undefined {
	const a = 2 + index % 7;
	const b = 3 + Math.floor(index / 7) % 9;
	const t = 4 + index;
	const c = 2 + index % 5;
	const right = a * t + b;
	switch (skill) {
		case 'linear-equations-one-var':
			return number(`What is the value of $x$ in $${a}x + ${b} = ${right}$?`, t,
				`${a}*x+${b}===${right}`, `Subtract ${b} from both sides, then divide by ${a}.`);
		case 'linear-functions':
			return number(`A linear function satisfies $f(0)=${b}$ and $f(${a})=${b + a * c}$. What is $f(${t + a})$?`,
				b + c * (t + a), `(x-${b})*${a} === ${t + a}*${a * c}`,
				`As the input increases by ${a}, the output increases by ${a * c}. The rate per unit is ${c}.`);
		case 'linear-equations-two-var':
			return number(`For the equation $${a}x + ${c}y = ${right + c * b - b}$, find $y$ when $x=${t}$.`,
				b, `${a}*${t}+${c}*x===${a * t + c * b}`,
				`Substitute ${t} for the given variable, subtract its term, and divide by ${c}.`);
		case 'systems-linear-equations':
			return number(`The equations $x+y=${t + b}$ and $x-y=${t - b}$ hold. What is $x$?`, t,
				`2*x===${t + b}+(${t - b})`, 'Add the equations to eliminate the other variable.');
		case 'linear-inequalities':
			return number(`What is the greatest integer $x$ satisfying $${a}x+${b} \\le ${right + a - 1}$?`, t,
				`${a}*x+${b}<=${right + a - 1} && ${a}*(x+1)+${b}>${right + a - 1}`,
				'After isolating the variable, find the largest integer at or below the bound.');
		case 'equivalent-expressions':
			return number(`In the expanded expression $${a}(x+${b})+${t}x$, what is the coefficient of $x$?`, a + t,
				`x===${a}+${t}`, 'Distribute the outside factor, then combine the coefficients of the variable.');
		case 'nonlinear-equations':
			return number(`What positive value of $x$ satisfies $x^2+${b}=${t * t + b}$?`, t,
				`x>0 && x*x+${b}===${t * t + b}`, 'Subtract the constant and take the positive square root.');
		case 'quadratic-functions':
			return number(`The function $g(x)=(x-${t})^2+${b}$ has a vertex at $(h,k)$. What is $h$?`, t,
				`(x-${t})*(x-${t})===0`, 'The squared part is smallest when it equals zero.');
		case 'exponential-functions':
			return number(`An exponential function is $g(x)=${t}(2)^x$. What is $g(${c})$?`, t * 2 ** c,
				`x===${t}*(2**${c})`, 'Evaluate the power first, then multiply by the starting value.');
		case 'ratios-rates-units':
			return number(`A machine fills ${a * b} bottles in ${a} minutes at a constant rate. How many can it fill in ${t + a} minutes?`,
				b * (t + a), `x*${a}===${a * b}*${t + a}`,
				'Find the number of bottles per minute and multiply by the new time.');
		case 'percentages':
			return number(`A club gives ${10 * a}% of its ${10 * t} tickets to volunteers. How many tickets go to volunteers?`, a * t,
				`100*x===${10 * a}*${10 * t}`, 'Write the percent as a fraction of 100, then multiply by the whole.');
		case 'one-variable-data':
			return number(`What is the mean of ${t - 3}, ${t - 1}, ${t + 1}, and ${t + 3}?`, t,
				`4*x===${t - 3}+(${t - 1})+(${t + 1})+(${t + 3})`,
				'Add all four values, then divide by four.');
		case 'two-variable-data':
			return number(`A line of best fit for a data set is $y=${a}x+${b}$. What is the predicted value of $y$ at $x=${t}$?`,
				right, `x===${a}*${t}+${b}`, 'Use the given input in the model rather than rounding an observed point.');
		case 'probability': {
			const blue = 1 + index % 18;
			const total = index < 18 ? 20 : 25;
			const green = total - blue;
			return number(`A box contains ${blue} blue and ${green} green tokens. One token is chosen at random. What percent chance is it blue?`,
				100 * blue / total, `${total}*x===100*${blue}`,
				'Divide the number of favourable outcomes by the total, then convert to a percent.');
		}
		case 'sample-inference': {
			const estimate = 37 + t;
			return number(`A representative sample estimates that ${estimate}% of a community supports a proposal, with a margin of error of ${a} percentage points. What is the lower endpoint, as a percent?`,
				estimate - a, `x+${a}===${estimate}`, 'Subtract the margin of error from the estimate to find the lower endpoint.');
		}
		case 'study-design': {
			const experiment = index % 2 === 0;
			const group = 2 * (t + 20);
			return experiment ? {
				stem: `Researchers randomly assign ${group} volunteers to two lamps with different light levels, then measure their reading speed. Which design feature supports a causal comparison?`,
				answer: 'Random assignment to the two light levels.',
				options: ['Recording the reading speeds.', 'Using two lamps.', 'Having an even number of volunteers.'],
				lesson: 'Random assignment helps balance the groups before they receive different treatments.'
			} : {
				stem: `A school randomly selects ${group} students from the entire school and asks them which lunch they prefer. Which conclusion is justified by the sampling method?`,
				answer: 'The responses can estimate preferences for the whole school.',
				options: ['Changing lunch will improve every student’s grades.', 'The sample gives the exact preference of every student.', 'The preferences can be generalised to all students in the country.'],
				lesson: 'A random sample supports estimates for the population it was drawn from.'
			};
		}
		case 'area-volume':
			return number(`A rectangular container has inside dimensions ${a} cm by ${t} cm by ${b} cm. What is its volume in cubic centimetres?`,
				a * t * b, `x===${a}*${t}*${b}`, 'Multiply the area of the base by the height.');
		case 'lines-angles-triangles': {
			const angle = 26 + 2 * (index % 65);
			return number(`One angle of an isosceles triangle measures ${angle}° and is the vertex angle between the equal sides. What is the measure, in degrees, of either base angle?`,
				(180 - angle) / 2,
				`2*x+${angle}===180`, 'The two base angles are equal, and all three angles sum to 180°.');
		}
		case 'right-triangles-trig':
			return number(`A right triangle has legs ${3 * t} and ${4 * t}. What is the length of its hypotenuse?`, 5 * t,
				`x>0 && x*x===${3 * t}*${3 * t}+${4 * t}*${4 * t}`,
				'Use the Pythagorean theorem, or recognise the scaled 3–4–5 right triangle.');
		case 'circles':
			return number(`A circle has equation $(x-${a})^2+(y+${b})^2=${t * t}$. What is its radius?`, t,
				`x>0 && x*x===${t * t}`, 'The right side of the standard circle equation is the radius squared.');
	}
}
