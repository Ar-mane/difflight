import type { ChangeAddress } from '../lib/change-address';
import { createGithubSource } from './github';
import { createGitlabSource } from './gitlab';
import type { ChangeSource } from './types';

const SOURCES = { gitlab: createGitlabSource, github: createGithubSource };

export const createSource = (address: ChangeAddress): ChangeSource =>
  SOURCES[address.host](address);
