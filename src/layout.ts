import { parse } from "@babel/parser";
import traverse from "@babel/traverse";
import generate from "@babel/generator";
import * as t from "@babel/types";
import fs from "fs-extra";
import path from "path";
import chalk from "chalk";

const LAYOUT_PKG = "@adminui-dev/antd-layout";
const WARDEN_SKIN_PKG = "../components/warden-skins";

async function patchLayoutFile(filePath: string) {
  const code = await fs.readFile(filePath, "utf8");

  if (!code.includes("<AntdLayout")) return;

  const ast = parse(code, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  });

  const layoutNames = new Set<string>();

  let hasWardenSkinImport = false;
  let changed = false;

  // 1. 收集 import
    traverse(ast, {
    ImportDeclaration(path) {
      const source = path.node.source.value;

      // layout package
      if (source === LAYOUT_PKG) {
        for (const spec of path.node.specifiers) {
          if (t.isImportSpecifier(spec)) {
            layoutNames.add(spec.local.name);
          }
        }
      }

      // wardenSkin 是否已经存在
      if (source === WARDEN_SKIN_PKG) {
        hasWardenSkinImport = true;
      }
    },
  });

  if (layoutNames.size === 0) return;

  // 2. 修改 JSX
  traverse(ast, {
    JSXOpeningElement(path) {
      const node = path.node;

      if (!t.isJSXIdentifier(node.name)) return;

      const name = node.name.name;

      // 只处理 AntdLayout
      if (!layoutNames.has(name)) return;

      // 是否已有 themeSkins
      const hasThemeSkins = node.attributes.some(attr =>
        t.isJSXAttribute(attr) &&
        t.isJSXIdentifier(attr.name) &&
        attr.name.name === "themeSkins"
      );

      if (hasThemeSkins) return;

      node.attributes.push(
        t.jsxAttribute(
          t.jsxIdentifier("themeSkins"),
          t.jsxExpressionContainer(
            t.identifier("wardenSkins")
          )
        )
      );

      changed = true;
    },
  });

  if (changed && !hasWardenSkinImport) {
    ast.program.body.unshift(
      t.importDeclaration(
        [
          t.importDefaultSpecifier(
            t.identifier("wardenSkins")
          ),
        ],
        t.stringLiteral(WARDEN_SKIN_PKG)
      )
    );
  }

    if (!changed && hasWardenSkinImport) return;

    const output = generate(ast, {
        retainLines: false,
        compact: false,
        concise: false,
        jsescOption: {
            minimal: true,
        },
    });

  await fs.writeFile(filePath, output.code);

  console.log(chalk.greenBright("✓") + " Updated:", path.relative(process.cwd(), filePath));
}


async function getLayoutFiles(dir: string): Promise<string[]> {
  const result: string[] = [];
  const items = await fs.readdir(dir);

  for (const item of items) {
    const full = path.join(dir, item);
    const stat = await fs.stat(full);

    if (stat.isDirectory()) {
      result.push(...await getLayoutFiles(full));
      continue;
    }

    if (/\.(ts|tsx)$/.test(item)) {
      result.push(full);
    }
  }

  return result;
}

async function updateLayouts(projectRoot: string) {
  const layoutsDir = path.join(projectRoot, "src/layouts");

  if (!(await fs.pathExists(layoutsDir))) return;

  const files = await getLayoutFiles(layoutsDir);

  for (const file of files) {
    await patchLayoutFile(file);
  }
}

export {updateLayouts}