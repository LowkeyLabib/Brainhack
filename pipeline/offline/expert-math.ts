import type { Exercise } from './math.ts';

function exact(stem: string, answer: number, verify: string, lesson: string): Exercise {
	return { stem, answer, lesson, check: 'x => ' + verify };
}

export const expertMath: Partial<Record<string, Exercise>> = {
	'linear-equations-one-var': exact(
		'For every real number $t$, $a(3t-4)+b(t+2)=17t-6$. What is the value of $a-b$?',
		-1, 'x===(2*17+6)/10-(17-3*((2*17+6)/10))',
		'Match coefficients to get $3a+b=17$ and $-4a+2b=-6$. Eliminating $b$ gives $a=4$ and $b=5$.'
	),
	'linear-functions': exact(
		'The function $f$ is linear. It satisfies $f(2)=7$ and $f(f(2))=22$. What is the value of $f(f(-2))$?',
		-14, 'x===7+((22-7)/(7-2))*(7+((22-7)/(7-2))*(-2-2)-2)',
		'The given points are $(2,7)$ and $(7,22)$, so $f(t)=3t+1$. Evaluate the inner function before the outer one.'
	),
	'linear-equations-two-var': exact(
		'A line through $(2,8)$ and $(8,2)$ crosses the line $y=2x-5$. What is the value of $3x$ at their crossing?',
		15, '2*(x/3)-5===2+(8-x/3) && x/3===5',
		'The intercept relation on the first line is $x+y=10$. Substitute $y=2x-5$ to find $3x=15$.'
	),
	'systems-linear-equations': exact(
		'A print shop sold 64 posters. Small posters cost 7 dollars and large posters cost 12 dollars. After giving a 20-dollar refund for a separate order, its net receipts were 573 dollars. How many small posters did it sell?',
		35, '7*x+12*(64-x)-20===573',
		'Restore the refund first. If all posters were large, receipts would be 768 dollars. Each small poster replaces 5 dollars of that total.'
	),
	'linear-inequalities': exact(
		'One subscription charges 32 dollars plus 7 dollars per visit. Another charges 68 dollars plus 4 dollars per visit. A customer wants the first plan to cost strictly less, but the difference must be at most 15 dollars. How many whole numbers of visits satisfy both conditions?',
		5, 'x===Array.from({length:13},(_,v)=>36-3*v).filter(d=>d>0&&d<=15).length',
		'The cost difference is $36-3v$. Solve $0<36-3v≤15$ to get $7≤v<12$.'
	),
	'equivalent-expressions': exact(
		'For all $t$, $(2t+a)(t-4)-(t+3)(t-5)$ is equal to $t^2+3t+b$. What is $a+b$?',
		-12, 'x===(3+6)+(15-4*(3+6))',
		'The coefficient of $t$ is $a-6$, so $a=9$. The constant term is $15-4a$.'
	),
	'nonlinear-equations': exact(
		'The graphs of $y=t^2-5t+2$ and $y=3t-10$ meet twice. What is the square of the difference between the two $y$-coordinates?',
		144, 'x===3**2*(8**2-4*12)',
		'Subtract the equations to get $t^2-8t+12=0$. The roots differ by 4, and the line changes 3 units per step.'
	),
	'quadratic-functions': exact(
		'A parabola has axis of symmetry $x=4$. It passes through $(1,24)$ and $(2,9)$. What is the value of $y$ where the parabola intersects the $y$-axis?',
		45, 'x===9+((24-9)/(3**2-2**2))*(4**2-2**2)',
		'Write $y=a(x-4)^2+k$. Subtract the two known outputs to find $a=3$, then evaluate at $x=0$.'
	),
	'exponential-functions': exact(
		'A population grows exponentially. Its size rises from 80 to 180 over two equal time periods. If the same growth factor continues, by how many individuals will it grow over the next two periods?',
		225, '80*(180+x)===180**2',
		'Every two periods multiply the population by $180/80=2.25$. Apply the same factor to 180 and subtract 180.'
	),
	'ratios-rates-units': exact(
		'On a 180-kilometer trip, a van covers the first 120 kilometers at 80 kilometers per hour. It stops for 15 minutes and then covers the final 60 kilometers at 48 kilometers per hour. What is its average speed in kilometers per hour, including the stop?',
		60, 'x*(120/80+15/60+60/48)===180',
		'Add the driving times and stop in hours, then divide the full trip distance by that total.'
	),
	'percentages': exact(
		'A store buys an item, marks its cost up by 60%, and then takes 25% off the marked price. A customer pays 126 dollars after adding 5% tax to the discounted price. What was the store’s original cost in dollars?',
		100, 'x*160*75*105===126*100**3',
		'Multiply the markup, discount, and tax factors. Divide the final payment by the product to recover the original cost.'
	),
	'one-variable-data': exact(
		'A group of 12 readings has a mean of 18. A second group of 8 readings has a mean of 23. When the highest reading is removed, the combined mean becomes 19. What number was removed?',
		39, 'x+19*19===12*18+8*23',
		'Use each group’s count to recover its total. The combined total falls from 400 to $19×19=361$.'
	),
	'two-variable-data': exact(
		'A line of best fit is $y=7+5t$. When $t=3$, the observed value is 6 below the prediction. When $t=9$, it is 6 above. What is the slope of the line through those two observed points?',
		7, 'x*(9-3)===(7+5*9+6)-(7+5*3-6)',
		'Calculate observed outputs by adding the signed residuals to the predictions, then use their rise over run.'
	),
	'probability': exact(
		'Among 120 members, 70 use the gym, 50 take a class, and 22 do neither. If a randomly selected member uses the gym, what is the probability that the member also takes a class? Enter the nearest whole percent without the percent sign.',
		31, 'x===Math.round(100*(70+50-(120-22))/70)',
		'The overlap is the sum of both groups minus their union. Given gym membership, the denominator is the 70 gym users.'
	),
	'sample-inference': exact(
		'A town of 2,400 people has two districts. In the North District, with 1,500 people, a random sample estimates 44% support with a 4-point margin of error. In the South District the sample estimates 60% support with a 5-point margin. What is the sum of the two districts’ lower estimated counts?',
		1095, 'x*100===1500*(44-4)+(2400-1500)*(60-5)',
		'Find the lower percentage for each district, apply it to that district’s population, then add both counts.'
	),
	'study-design': {
		stem: 'Researchers randomly sampled clinics in one city. At every participating clinic, they randomly assigned comparable appointment requests to a text reminder or a phone call. The text group had fewer missed visits. Which conclusion fits both parts of the design?',
		answer: 'The design supports a causal comparison for comparable requests at clinics in the city.',
		options: ['It supports a causal comparison for clinics throughout the country.', 'Random sampling assigned the reminder, while random assignment selected the clinics.', 'The result can only describe the text group because no comparison was made.'],
		lesson: 'Random sampling limits the population the result can represent. Random assignment supports the comparison between reminders.'
	},
	'area-volume': exact(
		'A right circular cone is cut parallel to its base halfway between the tip and the base. The small top cone has volume $18\\pi$. What is the volume of the remaining bottom part divided by $\\pi$?',
		126, 'x+18===18/(0.5**3)',
		'The small cone is similar to the original at a linear scale of one half, so it has one eighth of the original volume.'
	),
	'lines-angles-triangles': exact(
		'In triangle $ABC$, the exterior angle at $C$ is four times the measure of angle $B$. The interior angle at $C$ is 12° greater than the interior angle at $A$. What is angle $A$ in degrees?',
		72, '180-(x+12)===4*(180-12-2*x) && 180-12-2*x>0',
		'The exterior angle equals $A+B$, giving $A=3B$. Then $A+B+(A+12)=180$ gives $B=24$.'
	),
	'right-triangles-trig': exact(
		'From one point on level ground, the tangent of the angle of elevation to the top of a tower is $3/8$. After walking 20 meters directly toward the tower, the tangent is $3/5$. What is the tower height in meters?',
		20, 'x>0 && Math.abs((8*x/3)-(5*x/3)-20)<1e-9',
		'Express each horizontal distance using the height and the tangent. The two distances differ by 20 meters.'
	),
	'circles': exact(
		'A circle has center $(3,-1)$ and radius 10. The vertical line $x=9$ cuts the circle at two points. What is the distance between the two points?',
		16, 'x>0 && (x/2)**2+(9-3)**2===10**2',
		'The horizontal distance from the center to the chord is 6. Use a right triangle to find half the chord.'
	)
};
