const fs = require('fs');

// --- Helper Functions ---

/**
 * Parses a string representation of a number in any base (2-36) into a BigInt.
 * This is crucial for handling the alphanumeric values.
 * @param {string} stringValue The string to parse (e.g., "aed7015a346d635").
 * @param {number} base The base of the number (e.g., 15).
 * @returns {BigInt} The parsed BigInt number.
 */
function parseBigInt(stringValue, base) {
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
  let result = 0n;
  const baseBigInt = BigInt(base);

  for (const char of stringValue) {
    const digit = alphabet.indexOf(char.toLowerCase());
    if (digit === -1 || digit >= base) {
      throw new Error(`Invalid character '${char}' for base ${base}`);
    }
    result = result * baseBigInt + BigInt(digit);
  }
  return result;
}

/**
 * Computes the Greatest Common Divisor (GCD) for two BigInt numbers.
 */
function gcd(a, b) {
  return b === 0n ? a : gcd(b, a % b);
}

/**
 * Creates and simplifies a fraction object to maintain precision.
 */
function createFraction(num, den) {
  if (den === 0n) throw new Error("Denominator cannot be zero.");
  const commonDivisor = gcd(num, den);
  const simplifiedDen = den / commonDivisor;
  return simplifiedDen > 0n
    ? { num: num / commonDivisor, den: simplifiedDen }
    : { num: -num / commonDivisor, den: -simplifiedDen };
}

/**
 * Multiplies two fraction objects.
 */
function multiplyFractions(f1, f2) {
  return createFraction(f1.num * f2.num, f1.den * f2.den);
}

/**
 * Adds two fraction objects.
 */
function addFractions(f1, f2) {
  const newNum = f1.num * f2.den + f2.num * f1.den;
  const newDen = f1.den * f2.den;
  return createFraction(newNum, newDen);
}

// --- Main Program Logic ---

/**
 * Finds the polynomial constant 'c' by interpolating k points.
 * @param {string} filePath The path to the input JSON file.
 */
function findPolynomialConstant(filePath) {
  try {
    // 1. READ and PARSE the JSON file
    console.log(`Reading data from: ${filePath}`);
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(fileContent);

    const { n, k } = data.keys;
    if (k === undefined || n === undefined) {
      throw new Error('JSON "keys" object must contain "n" and "k".');
    }

    // 2. EXTRACT and DECODE all available points
    const allPoints = [];
    for (const key in data) {
      if (key === 'keys') continue; // Skip the metadata key
      
      const x = BigInt(key);
      const yData = data[key];
      const y = parseBigInt(yData.value, parseInt(yData.base, 10));
      
      allPoints.push({ x, y });
    }

    if (allPoints.length < k) {
      throw new Error(`Not enough points provided. Need ${k}, but found ${allPoints.length}.`);
    }

    // 3. SELECT the first 'k' points to define the polynomial
    const points = allPoints.slice(0, k);
    console.log(`Using the first ${k} of ${n} available points to solve.`);
    
    // Optimization: If a point with x=0 is among the k points, its y-value is the answer.
    const pointAtZero = points.find(p => p.x === 0n);
    if (pointAtZero) {
        console.log(`\n💡 Optimization: Point (0, ${pointAtZero.y}) found!`);
        console.log(`The constant 'c' is the y-value at x=0.`);
        printResult(pointAtZero.y);
        return;
    }

    // 4. APPLY Lagrange Interpolation to find c = P(0)
    let constantC = createFraction(0n, 1n); // Initialize sum as zero

    for (let j = 0; j < points.length; j++) {
      const y_j = points[j].y;
      let lagrangeBasis = createFraction(1n, 1n); // Initialize product as one

      for (let i = 0; i < points.length; i++) {
        if (i === j) continue;
        const term = createFraction(-points[i].x, points[j].x - points[i].x);
        lagrangeBasis = multiplyFractions(lagrangeBasis, term);
      }
      
      const termToAdd = multiplyFractions({ num: y_j, den: 1n }, lagrangeBasis);
      constantC = addFractions(constantC, termToAdd);
    }
    
    printResult(constantC);

  } catch (error) {
    console.error(`\n[ERROR] An error occurred: ${error.message}`);
  }
}

/**
 * Prints the final result in a formatted way.
 */
function printResult(result) {
    console.log("\n-------------------------------------");
    if (typeof result === 'bigint') {
        console.log(`✅ Calculated Constant 'c': ${result.toString()}`);
    } else if (result.den === 1n) {
        console.log(`✅ Calculated Constant 'c': ${result.num.toString()}`);
    } else {
        console.log(`✅ Calculated Constant 'c': ${result.num.toString()} / ${result.den.toString()}`);
    }
    console.log("-------------------------------------");
}

// --- Script Execution ---
// Get the file name from the command line, or use a default.
const inputFile = process.argv[2] || 'input1.json';
findPolynomialConstant(inputFile);