#!/usr/bin/env node

import { Command } from "commander";
import { installSkin } from "./skin";
import { updateLayouts } from "./layout";

const program = new Command();

program
  .name('create-antd-skin')
  .description("Add a leather theme to an antd-layout project")
  .version("1.0.0")
  .argument("[skin-name]", 'Skin name')
  .action(async (skinName?: string) => {

    await installSkin(skinName);
    await updateLayouts(process.cwd());
    
  });

program.parse();