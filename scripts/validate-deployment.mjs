import { readFileSync } from 'node:fs';
import YAML from 'yaml';
import Ajv from 'ajv/dist/2020.js';
const schema = JSON.parse(readFileSync('.demo/render-schema.json', 'utf8'));
const validate = new Ajv({ allErrors: true, strict: false, validateFormats: false }).compile(
  schema,
);
const config = YAML.parse(readFileSync('render.yaml', 'utf8'));
if (!validate(config)) {
  console.error(validate.errors);
  process.exit(1);
}
console.log('render.yaml passes the official Render JSON schema.');
