import { mountApp, createEmptyState } from './ui'

const root = document.getElementById('app')
if (root) void mountApp(root, createEmptyState())
