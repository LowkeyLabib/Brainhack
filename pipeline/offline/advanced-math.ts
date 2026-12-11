import type { Exercise } from './math.ts';

function numeric(stem: string, answer: number, predicate: string, lesson: string): Exercise {
	return { stem, answer, lesson, check: 'x => ' + predicate };
}

export const advancedMath: Record<string, Exercise> = {
	'linear-equations-one-var': numeric(
		'An equation is $4(2x-3)-3(x+4)=2(3x-7)-19$. What is $x$?',
		9, '4*(2*x-3)-3*(x+4)===2*(3*x-7)-19', 'Expand both sides first. The equation simplifies to $5x-24=6x-33$.'
	),
	'linear-functions': numeric(
		'A linear function satisfies $f(f(1))=13$ and $f(1)=5$. What is $f(8)$?',
		19, '(x-5)*(5-1)===(13-5)*(8-1)', 'The composition gives $f(5)=13$. Use the points $(1,5)$ and $(5,13)$ to find the slope.'
	),
	'linear-equations-two-var': numeric(
		'The line $3x+4y=36$ has intercepts $(a,0)$ and $(0,b)$. What is the value of $7x-2y$ at the midpoint between the intercepts?',
		33, '2*x===7*(36/3)-2*(36/4)', 'The intercepts are 12 and 9. Average the coordinates of the two intercept points separately.'
	),
	'systems-linear-equations': numeric(
		'Three adult and four student tickets cost 64 dollars. Five adult and two student tickets cost 74 dollars. What do two adult and three student tickets cost, in dollars?',
		45, '14*x===11*64-74', 'Double the second equation and subtract the first to get the adult price of 12 dollars. Substitute to get the student price of 7 dollars.'
	),
	'linear-inequalities': numeric(
		'A whole number $n$ satisfies $3(n-2)<2n+7$ and $5-2n<-3$. How many possible values of $n$ satisfy both?',
		8, 'x===Math.ceil(13)-Math.floor(4)-1', 'The first inequality gives $n<13$. Dividing the second by a negative reverses the sign and gives $n>4$.'
	),
	'equivalent-expressions': numeric(
		'For every $x$, $(x+3)(2x-a)-(x-1)(x+4)=x^2+5x+10$. What is $a$?',
		-2, '6-x-3===5 && -3*x+4===10', 'Equate the coefficients of $x$ to get $3-a=5$, then verify against the constant term.'
	),
	'nonlinear-equations': numeric(
		'The graphs of $y=x^2-6x+5$ and $y=2x-2$ intersect in two points. What is the positive difference between their $x$-coordinates?',
		6, 'x>0 && x*x===8**2-4*7', 'Equating the expressions gives $x^2-8x+7=0$. Factor it to get the two $x$-coordinates.'
	),
	'quadratic-functions': numeric(
		'A quadratic has zeros at $x=2$ and $x=8$. Its graph passes through $(0,32)$. What is its minimum value?',
		-18, 'x===(32/(2*8))*((2+8)/2-2)*((2+8)/2-8)', 'Use $f(x)=a(x-2)(x-8)$ and $f(0)=32$ to get $a=2$. The minimum occurs halfway between the zeros.'
	),
	'exponential-functions': numeric(
		'An exponential function has the form $g(t)=ab^t$ with positive constants. If $g(2)=36$ and $g(5)=972$, what is $g(1)$?',
		12, 'x>0 && x**3*972===36**4', 'Three steps multiply the output by $972/36=27$, so one step multiplies it by 3. Work back one step from 36.'
	),
	'ratios-rates-units': numeric(
		'A filter processes 4 litres every 50 seconds. A second processes 3 litres every 40 seconds. At constant rates, how many litres do they process together in 10 minutes?',
		93, 'x*200===600*(4*4+3*5)', 'Convert both rates to litres per second and multiply their sum by 600 seconds.'
	),
	'percentages': numeric(
		'A price rose by 25%, then fell by 20%, then fell by a further 15 dollars. The final price was 65 dollars. What was the original price in dollars?',
		80, 'x*125*80===10000*(65+15)', 'The first two multipliers are 1.25 and 0.80, whose product is 1. Undo the final fixed discount.'
	),
	'one-variable-data': numeric(
		'A class of 18 students scored a mean of 74 on a quiz. After one score was removed, the remaining mean was 76. What score was removed?',
		40, 'x+17*76===18*74', 'Convert both means to totals and subtract. Remember that the second mean is over 17 students.'
	),
	'two-variable-data': numeric(
		'A line of best fit predicts $y=14+3x$. At $x=4$, the observed value is 5 below the prediction. At $x=9$, it is 4 above. How much larger is the second observed value?',
		24, 'x===(14+3*9+4)-(14+3*4-5)', 'The line rises by $3(9-4)=15$. The change in residual adds $4-(-5)=9$.'
	),
	'probability': numeric(
		'A box has 6 red and 4 blue tokens. Two tokens are drawn without replacement. What is the probability that exactly one is red? Enter the nearest whole percent without the percent sign.',
		53, 'x===Math.round(100*(6*4+4*6)/(10*9))', 'Count both orders, red then blue and blue then red. There are 10 choices for the first draw and 9 for the second.'
	),
	'sample-inference': numeric(
		'A random sample estimates 62% support with a margin of error of 4 percentage points. If the population has 2,500 members, what is the lower endpoint of the corresponding estimated count?',
		1450, '100*x===(62-4)*2500', 'Subtract 4 percentage points before multiplying by the population size.'
	),
	'study-design': {
		stem: 'A researcher randomly selects 100 city commuters. Those who already cycle report shorter commutes than those who drive. Which conclusion is supported by this design?',
		answer: 'The sample can provide evidence of an association for commuters in the city.',
		options: ['Switching to cycling would shorten each city commuter’s trip.', 'Cycling causes shorter commutes because the commuters were selected randomly.', 'The result applies equally to commuters across the country.'],
		lesson: 'Random sampling supports a conclusion about the sampled population. Random assignment is what supports a causal comparison.'
	},
	'area-volume': numeric(
		'A rectangular tank is 18 cm long and 12 cm wide. A solid cube of side 6 cm is lowered fully underwater without spilling any water. By how many centimetres does the water rise?',
		1, 'x*18*12===6**3', 'The cube displaces its own volume. Divide that displacement by the area of the tank floor.'
	),
	'lines-angles-triangles': numeric(
		'In triangle $ABC$, angle $A$ is 18° larger than angle $B$. The exterior angle at $C$ is twice angle $A$ minus 18°. If angle $C$ is 72°, what is angle $B$ in degrees?',
		45, 'x+(x+18)===180-72 && 2*(x+18)-18===180-72', 'The exterior angle is $180-72=108$ degrees. Solve using the relationship between angles $A$ and $B$.'
	),
	'right-triangles-trig': numeric(
		'A right triangle has altitude 12 from the right angle to the hypotenuse. The altitude divides the hypotenuse into segments of lengths 9 and $x$. What is the full hypotenuse length?',
		25, 'x>9 && 9*(x-9)===12**2', 'The two smaller triangles are similar. The square of the altitude equals the product of the two hypotenuse segments.'
	),
	'circles': numeric(
		'A circle passes through $(2,1)$ and $(10,1)$, and its centre has $y$-coordinate 4. What is the radius of the circle?',
		5, 'x>0 && x*x===((10-2)/2)**2+(4-1)**2', 'The perpendicular bisector of the horizontal chord is at $x=6$. Use the distance from $(6,4)$ to either endpoint.'
	)
};
