#!/usr/bin/env node

import { Command } from "commander";
import { installSkin } from "./skin";
import { updateLayouts } from "./layout";

const program = new Command();

program
  .name('create-antd-skin')
  .description("Add a system skin to your project for @adminui-dev/admin-layout")
  .version("1.2.6")
  .argument("[skin-name]", "Skin name")
  .option("--list","Get a list of skin names")
  .action(async (skinName?: string) => {    
    await installSkin(skinName);
    await updateLayouts(process.cwd());
    
  });

program.parse();