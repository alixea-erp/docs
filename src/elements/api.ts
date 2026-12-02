/**
 * Components and add-ons ("elements") as published by the Alixea console, plus the public files of
 * their repositories (README, icon). Everything here is fetched at build time; no API key is needed.
 */

export type ElementType = 'component' | 'addon';

export type ElementBadge = 'new' | 'beta';

export type Repository = {
  owner: string;
  repo: string;
  ref: string;
  /** Base url for files on GitHub's web UI, with a trailing slash */
  blobBaseUrl: string;
  /** Base url for raw file contents, with a trailing slash */
  rawBaseUrl: string;
};

/** The parsed `alixea.yaml` of an element, as the console returns it (common/stack/ComponentConfigDocuments.ts) */
export type ElementConfig = {
  defaultContainer?: string;
  hosts?: { name?: string; identifier: string; serviceName?: string; endpoint?: boolean; port?: number }[];
  connectionStrings?: { name: string; value: string; description?: string }[];
  parameterGroups?: {
    identifier: string;
    name?: string;
    description?: string;
    toggleable?: boolean;
    defaultValue?: boolean;
    parameters: { identifier: string; name?: string; description?: string; type: string; defaultValue?: string | number | boolean }[];
  }[];
  environmentVariables?: { identifier: string; defaultValue?: string | number | boolean }[];
  storage?: { identifier: string; sizeMiB: number }[];
};

export type Element = {
  identifier: string;
  name: string;
  type: ElementType;
  componentID: number;
  description: string;
  features?: string[];
  versions: string[];
  badge?: ElementBadge;
  hidden: boolean;
  /** Repository url as listed by the API, e.g. https://github.com/alixea-erp/component-astro */
  url: string;
  repository: Repository;
  /** The `package` value for `alixea.yaml`: repository url + the newest version */
  package: string;
  iconUrl: string;
  /** Id of the docs page for this element, e.g. `development/components/astro` */
  pageId: string;
  /** Raw README.md of the repository (unmodified) */
  readme: string;
  /** What the container starts with, from the Console */
  developmentStartupCommand?: string;
  productionStartupCommand?: string;
  /** Parsed alixea.yaml of the newest version, when the Console gives it out (needs API_KEY) */
  config?: ElementConfig;
};

export const API_URL = import.meta.env.API_URL || import.meta.env.VITE_API_URL || 'https://alixea.dev';
// Lets the docs read the configuration of an element (stack.loadComponent). Without it the pages are built without
// their reference section.
const API_KEY = import.meta.env.API_KEY || import.meta.env.VITE_API_KEY;

const TYPE_BY_ID: Record<number, ElementType> = { 1: 'component', 2: 'addon' };

export const ELEMENT_TYPES: ElementType[] = ['component', 'addon'];

/** Per-type naming used in generated content and urls */
export const TYPE_INFO: Record<
  ElementType,
  { label: string; directory: string; overview: { title: string; href: string } }
> = {
  component: {
    label: 'component',
    directory: 'development/components',
    overview: { title: 'Components', href: '/development/components' },
  },
  addon: {
    label: 'add-on',
    directory: 'development/add-ons',
    overview: { title: 'Add-ons', href: '/development/add-ons' },
  },
};

type ApiElement = {
  componentTypeID: number;
  componentID: number;
  identifier: string;
  name: string;
  description: string;
  features?: string[] | null;
  versions: string[];
  badge?: string | null;
  hidden?: boolean;
  url: string;
  developmentStartupCommand?: string | null;
  productionStartupCommand?: string | null;
  config?: ElementConfig | null;
};

/** Splits a GitHub repository url (https, git@ or with a #ref) into its parts */
export const parseRepositoryUrl = (repositoryUrl: string): Repository | undefined => {
  try {
    const httpUrl = repositoryUrl.replace(/^git@([^:]+):(.+)$/, 'https://$1/$2');
    const url = new URL(httpUrl);
    if (url.host !== 'github.com') return undefined;

    const [, owner, repoWithSuffix, ...subpathParts] = url.pathname.split('/');
    if (!owner || !repoWithSuffix) return undefined;
    const repo = repoWithSuffix.replace(/\.git$/, '');
    const ref = url.hash.replace(/^#/, '') || 'main';
    const subpath = subpathParts.filter(Boolean).join('/');
    const subpathSegment = subpath ? `${subpath}/` : '';

    return {
      owner,
      repo,
      ref,
      blobBaseUrl: `https://github.com/${owner}/${repo}/blob/${ref}/${subpathSegment}`,
      rawBaseUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${subpathSegment}`,
    };
  } catch {
    return undefined;
  }
};

const fetchText = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.text();
};

const toElement = async (api: ApiElement): Promise<Element> => {
  const type = TYPE_BY_ID[api.componentTypeID];
  if (!type) throw new Error(`Unknown component type ${api.componentTypeID} for "${api.identifier}"`);

  const repository = parseRepositoryUrl(api.url);
  if (!repository) throw new Error(`Cannot parse the repository url "${api.url}" of "${api.identifier}"`);

  const version = api.versions.at(-1) ?? repository.ref;
  const badge = api.badge === 'new' || api.badge === 'beta' ? api.badge : undefined;
  return {
    identifier: api.identifier,
    name: api.name,
    type,
    componentID: api.componentID,
    description: api.description,
    features: api.features ?? undefined,
    versions: api.versions,
    badge,
    hidden: api.hidden === true,
    url: api.url,
    repository,
    package: `${api.url.replace(/#.*$/, '')}#${version}`,
    iconUrl: `${repository.rawBaseUrl}.alixea/icon.svg`,
    pageId: `${TYPE_INFO[type].directory}/${api.identifier}`,
    readme: await fetchText(`${repository.rawBaseUrl}README.md`),
    developmentStartupCommand: api.developmentStartupCommand ?? undefined,
    productionStartupCommand: api.productionStartupCommand ?? undefined,
    config: (await fetchElementConfig(api.identifier)) ?? undefined,
  };
};

/**
 * The parsed alixea.yaml of an element. Only the Console has it (it keeps the configuration of every component
 * version), and only for callers with the API key; without one the element is described without it.
 */
const fetchElementConfig = async (identifier: string): Promise<ElementConfig | undefined> => {
  if (!API_KEY) return undefined;
  try {
    const response = await fetch(`${API_URL}/api/trpc/stack.loadComponent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, token: API_KEY }),
    });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const {
      result: { data },
    } = await response.json();
    if (data?.status !== 'ok') throw new Error(data?.status ?? 'unknown error');
    return data.component?.config ?? undefined;
  } catch (error) {
    console.warn(`Could not load the configuration of "${identifier}": ${(error as Error).message}`);
    return undefined;
  }
};

let elementsPromise: Promise<Element[]> | undefined;

/**
 * All elements listed by the Console, with their READMEs. Fetched once per process; the content collections and
 * the generated pages share the result.
 */
export const fetchElements = (): Promise<Element[]> => {
  elementsPromise ??= (async () => {
    const response = await fetch(`${API_URL}/api/trpc/stack.listPreviewComponents`);
    if (!response.ok) throw new Error(`Failed to list elements: ${response.status} ${response.statusText}`);
    const {
      result: { data },
    } = await response.json();
    if (!data || data.status !== 'ok') throw new Error(`Failed to list elements: ${JSON.stringify(data)}`);

    // Starter kits and any type added later have no pages here
    return Promise.all((data.components as ApiElement[]).filter((element) => TYPE_BY_ID[element.componentTypeID]).map(toElement));
  })().catch((error) => {
    elementsPromise = undefined; // Let the next call retry
    throw error;
  });
  return elementsPromise;
};

/** Sort order shared by the sidebar (Starlight's autogenerate), the element lists and the overviews */
export const compareElements = (
  a: { identifier: string; order?: number },
  b: { identifier: string; order?: number },
) => {
  const [aOrder, bOrder] = [a.order ?? Infinity, b.order ?? Infinity];
  if (aOrder !== bOrder) return aOrder < bOrder ? -1 : 1;
  return a.identifier.localeCompare(b.identifier, 'en');
};
