import fs from "fs-extra";
import path from "path";
import inquirer from "inquirer";
import chalk from "chalk";
import ora from "ora";

interface SkinInfo {
  name: string;
  path: string;
}

type EntryExt = "tsx" | "ts";

/** 按 tsx > ts 优先级返回目录中已存在的入口文件；都不存在返回 null */
async function findExistingEntry(
  dir: string
): Promise<{ source: string; ext: EntryExt } | null> {
  const candidates: EntryExt[] = ["tsx", "ts"];

  for (const ext of candidates) {
    const file = path.join(dir, `index.${ext}`);
    if (await fs.pathExists(file)) {
      return { source: file, ext };
    }
  }

  return null;
}

/** 源皮肤目录必须有入口，缺失时抛错 */
async function findSkinEntry(skinDir: string) {
  const entry = await findExistingEntry(skinDir);

  if (!entry) {
    throw new Error(
      `No skin entry found in ${skinDir}. Expected index.ts or index.tsx`
    );
  }

  return entry;
}

/** 目标项目入口：已有则沿用，没有则默认 index.ts */
async function resolveTargetIndexFile(skinRoot: string): Promise<string> {
  const existing = await findExistingEntry(skinRoot);

  return existing
    ? existing.source
    : path.join(skinRoot, "index.ts");
}

async function getSkinList(): Promise<SkinInfo[]> {
  const skinsDir = path.join(__dirname, "../skins");

  if (!fs.existsSync(skinsDir)) {
    return [];
  }

  const dirs = await fs.readdir(skinsDir);

  return dirs
    .map(name => ({
      name,
      path: path.join(skinsDir, name),
    }))
    .filter(item => {
      return fs.statSync(item.path).isDirectory();
    });
}

async function copySkinFiles(
  skinName: string,
  skinDir: string,
  projectRoot: string
) {
  const entry = await findSkinEntry(skinDir);

  const skinImagesDir = path.join(skinDir, "images");

  const targetSkinDir = path.join(
    projectRoot,
    "src/components/warden-skins",
    skinName
  );

  const targetImagesDir = path.join(
    projectRoot,
    "public/images/skins",
    skinName
  );

  await fs.ensureDir(targetSkinDir);
  await fs.copy(
    entry.source,
    path.join(targetSkinDir, `index.${entry.ext}`)
  );

  if (fs.existsSync(skinImagesDir)) {
    await fs.copy(
      skinImagesDir,
      targetImagesDir
    );
  }
}

async function updateSkinIndex(
  skinName: string,
  projectRoot: string
) {
  const skinRoot = path.join(
    projectRoot,
    "src/components/warden-skins"
  );

  await fs.ensureDir(skinRoot);

  const indexFile = await resolveTargetIndexFile(skinRoot);

  const dirs = (await fs.readdir(skinRoot))
    .filter(item => item !== "index.ts" && item !== "index.tsx")
    .filter(item =>
      fs.statSync(path.join(skinRoot, item)).isDirectory()
    );

  const skinNames = Array.from(
    new Set([...dirs, skinName])
  );

  const imports = skinNames
    .map(name => {
      const varName = toCamelCase(name);

      return `import ${varName} from "./${name}"`;
    })
    .join("\n");

  const exports = skinNames
    .map(name => toCamelCase(name))
    .join(", ");

  const content = `${imports}

export default [${exports}]
`;

  await fs.writeFile(indexFile, content);
}

function toCamelCase(str: string) {
  return str.replace(/-([a-z])/g, (_, group1) => group1.toUpperCase())
  .replace(/^\w/, s => s.toLowerCase());
}

// function toPascalCase(str: string) {
//   return str
//     .replace(/-([a-z])/g, (_, g1) => g1.toUpperCase())
//     .replace(/^[a-z]/, s => s.toUpperCase());
// }


function toKebabCase(str: string) {
    const lowerFirst = str.charAt(0).toLowerCase() + str.slice(1);
    return lowerFirst.replace(/([A-Z])/g, '-$1').toLowerCase();
}

async function installSkin(skinName?: string) {
  const cwd = process.cwd();

  const skins = await getSkinList();

  if (!skins.length) {
    console.error(chalk.red("× No skins found."));
    process.exit(1);
  }

  let selectedSkin = skinName;

  if (!skinName) {
    const answer = await inquirer.prompt([
      {
        type: "list",
        name: "skin",
        message: "Choose a skin",
        choices: skins.map(item => ({
          name: toCamelCase(item.name),
          value: item.name,
        })),
      },
    ]);
    selectedSkin = answer.skin as string;
  } else {
    selectedSkin = toKebabCase(skinName!);
  }

  const skin = skins.find(item => item.name === selectedSkin);

  if (!skin) {
    console.error(chalk.red(`× Skin "${selectedSkin}" not found. can only be [${skins.join(",")}]`));
    process.exit(1);
  }

  const spinner = ora(`Installing skin "${selectedSkin}"...`).start();

  try {
    await copySkinFiles(selectedSkin!, skin.path, cwd);
    await updateSkinIndex(selectedSkin!, cwd);

    spinner.succeed(`Skin "${selectedSkin}" installed.`);

    console.log(chalk.greenBright(`✨ Skin installed successfully!`));
    console.log(chalk.gray(`// Simply adding the skin name to the settings will take effect, e.g.
const layoutConfig: LayoutConfig = {
  skinName: "${toCamelCase(selectedSkin) ?? "<skin-name>"}",
  ...
}`));
  } catch (e) {
    spinner.fail("Install skin failed.");
    console.error(e);
    process.exit(1);
  }
}

export { installSkin };