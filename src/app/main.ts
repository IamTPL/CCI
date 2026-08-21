import { mountShell } from './shell'

const root = document.getElementById('app')
if (root) void mountShell(root)
