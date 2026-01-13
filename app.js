const Jimp = require('jimp');
const inquirer = require('inquirer');
const { existsSync } = require('node:fs');

const addTextWatermarkToImage = async function (
  inputFile,
  outputFile,
  text,
  addon
) {
  const image = await Jimp.read(inputFile);

  if (addon) {
    applyAddon(image, addon);
  }

  const font = await Jimp.loadFont(Jimp.FONT_SANS_32_BLACK);
  const textData = {
    text: text,
    alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER,
    alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE,
  };

  image.print(font, 0, 0, textData, image.getWidth(), image.getHeight());
  await image.quality(100).writeAsync(outputFile);
};

const addImageWatermarkToImage = async function (
  inputFile,
  outputFile,
  watermarkFile,
  addon
) {
  const image = await Jimp.read(inputFile);

  if (addon) {
    applyAddon(image, addon);
  }

  const watermark = await Jimp.read(watermarkFile);
  const x = image.getWidth() / 2 - watermark.getWidth() / 2;
  const y = image.getHeight() / 2 - watermark.getHeight() / 2;

  image.composite(watermark, x, y, {
    mode: Jimp.BLEND_SOURCE_OVER,
    opacitySource: 0.5,
  });
  await image.quality(100).writeAsync(outputFile);
};

const applyAddon = (image, addon) => {
  switch (addon) {
    case 'make image brighter':
      image.brightness(0.3);
      break;
    case 'increase contrast':
      image.contrast(0.75);
      break;
    case 'make image b&w':
      image.greyscale();
      break;
    case 'invert image':
      image.invert();
      break;
  }
};

let selectedAddon = null;

const prepareOutputFilename = (filename) => {
  const [name, ext] = filename.split('.');
  return `${name}-with-watermark.${ext}`;
};

const startApp = async () => {
  // Ask if user is ready
  const answer = await inquirer.prompt([
    {
      name: 'start',
      message:
        'Hi! Welcome to "Watermark manager". Copy your image files to `/img` folder. Then you\'ll be able to use them in the app. Are you ready?',
      type: 'confirm',
    },
  ]);

  // if answer is no, just quit the app
  if (!answer.start) process.exit();

  // ask about input file and watermark type
  const options = await inquirer.prompt([
    {
      name: 'inputImage',
      type: 'input',
      message: 'What file do you want to mark?',
      default: 'test.jpg',
    },
    {
      name: 'watermarkType',
      type: 'list',
      choices: ['Text watermark', 'Image watermark'],
    },
  ]);

  const answerAddon = await inquirer.prompt([
    {
      name: 'start',
      message: 'Do you like to add something extra?',
      type: 'confirm',
    },
  ]);
  if (answerAddon.start) {
    const optionsAddon = await inquirer.prompt([
      {
        name: 'option',
        type: 'list',
        choices: [
          'make image brighter',
          'increase contrast',
          'make image b&w',
          'invert image',
        ],
      },
    ]);
    selectedAddon = optionsAddon.option;
  }

  if (options.watermarkType === 'Text watermark') {
    if (!existsSync('./img/' + options.inputImage)) {
      console.log('Something went wrong... Try again');
      startApp();
    }
    const text = await inquirer.prompt([
      {
        name: 'value',
        type: 'input',
        message: 'Type your watermark text:',
      },
    ]);
    options.watermarkText = text.value;

    try {
      await addTextWatermarkToImage(
        './img/' + options.inputImage,
        './img/' + prepareOutputFilename(options.inputImage),
        options.watermarkText,
        selectedAddon
      );
      console.log('Success');
      startApp();
    } catch (error) {
      console.log('Something went wrong... Try again');
      startApp();
    }
  } else {
    const image = await inquirer.prompt([
      {
        name: 'filename',
        type: 'input',
        message: 'Type your watermark name:',
        default: 'logo.png',
      },
    ]);
    options.watermarkImage = image.filename;

    if (!existsSync('./img/' + options.watermarkImage)) {
      console.log('Something went wrong... Try again');
      startApp();
    }

    try {
      await addImageWatermarkToImage(
        './img/' + options.inputImage,
        './img/' + prepareOutputFilename(options.inputImage),
        './img/' + options.watermarkImage,
        selectedAddon
      );
      console.log('Success');
      startApp();
    } catch (error) {
      console.log('Something went wrong... Try again');
      startApp();
    }
  }
};

startApp();
