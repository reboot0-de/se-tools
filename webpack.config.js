const path = require('path');
const fs = require('fs');

/**
 * Discovers all module entry files within the given directory recursively.
 * Returns an object with module paths relative to `modules/` as keys and entry paths as values.
 */
function getModuleEntries(dir = path.resolve(__dirname, 'modules'), baseDir = dir)
{
  const entries = {};
  if (!fs.existsSync(dir)) { return entries; }

  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items)
  {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory())
    {
      Object.assign(entries, getModuleEntries(fullPath, baseDir));
    }
    else if (item.isFile() && /\.(mjs|js)$/.test(item.name))
    {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      const entryKey = relPath.replace(/\.(mjs|js)$/, '');
      const entryPath = './' + path.relative(__dirname, fullPath).replace(/\\/g, '/');

      entries[entryKey] = entryPath;
    }
  }

  return entries;
}

module.exports = (env = {}, argv = {}) =>
{
  const mode = argv.mode || 'production';
  const moduleEntries = getModuleEntries();

  let entries = {};
  let cleanOutput = false;

  if (env.module)
  {
    const target = env.module;
    if (target === 'all')
    {
      entries = {
        'se-tools': './build.js',
        ...moduleEntries,
      };
      cleanOutput = true;
    }
    else if (target === 'se-tools')
    {
      entries = { 'se-tools': './build.js' };
    }
    else if (moduleEntries[target])
    {
      entries[target] = moduleEntries[target];
    }
    else
    {
      const available = Object.keys(moduleEntries).join(', ');
      throw new Error(`Module "${target}" not found. Available modules: ${available}`);
    }
  }
  else if (env['modules-only'])
  {
    entries = moduleEntries;
  }
  else if (env['bundle-only'])
  {
    entries = { 'se-tools': './build.js' };
  }
  else
  {
    // Default: bundle every module into its own browser-compatible file while additionally bundling all of them into one
    entries = {
      'se-tools': './build.js',
      ...moduleEntries,
    };
    cleanOutput = true;
  }

  return {
    mode,
    entry: entries,
    module: {
      rules: [
        {
          test: /\.m?js$/,
          exclude: /(node_modules)/,
          use: {
            loader: 'babel-loader',
          },
        },
      ],
    },
    resolve: {
      extensions: ['.mjs', '.js'],
    },
    output: {
      filename: '[name].min.js',
      path: path.resolve(__dirname, 'dist'),
      clean: cleanOutput,
    },
  };
};
