import { githubApi } from './adminApi';

const DEFAULT_IMAGE_EXTENSION = 'jpg';

export function normalizeUploadFileName(fileName: string, fallbackExtension = DEFAULT_IMAGE_EXTENSION) {
    const safeFallback = sanitizeExtension(fallbackExtension || DEFAULT_IMAGE_EXTENSION);
    const hasExtension = /\.[^./\\]+$/.test(fileName);
    const extension = hasExtension ? sanitizeExtension(fileName.split('.').pop() || safeFallback) || safeFallback : safeFallback;
    const baseName = (fileName
        .replace(/\.[^/.]+$/, '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 90)
        .replace(/^-+|-+$/g, '')) || 'imagem';

    return `${baseName}.${extension}`;
}

export function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result?.toString() || '').split(',')[1]);
        reader.onerror = error => reject(error);
    });
}

export async function resolveUploadPath(
    directory: string,
    fileName: string,
    usedNames: Set<string>,
    fallbackExtension = DEFAULT_IMAGE_EXTENSION
) {
    const normalizedName = normalizeUploadFileName(fileName, fallbackExtension);
    const existingNames = await listExistingFileNames(directory);
    const availableName = getAvailableFileName(normalizedName, existingNames, usedNames);

    return `${directory.replace(/\/+$/, '')}/${availableName}`;
}

export async function uploadFileToDirectory(
    file: File,
    directory: string,
    usedNames: Set<string>,
    messagePrefix: string,
    fallbackExtension = DEFAULT_IMAGE_EXTENSION
) {
    const ghPath = await resolveUploadPath(directory, file.name, usedNames, fallbackExtension);
    const base64Content = await fileToBase64(file);

    await githubApi('write', ghPath, {
        content: base64Content,
        isBase64: true,
        message: `${messagePrefix} ${ghPath}`,
    });

    return ghPath;
}

function sanitizeExtension(extension: string) {
    return extension.toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function listExistingFileNames(directory: string) {
    try {
        const result = await githubApi('list', directory);
        const items = Array.isArray(result?.data) ? result.data : [];

        return new Set(
            items
                .filter((item: any) => item?.name && (!item.type || item.type === 'file'))
                .map((item: any) => String(item.name).toLowerCase())
        );
    } catch (error: any) {
        const message = String(error?.message || '').toLowerCase();
        if (message.includes('nao encontrado') || message.includes('não encontrado') || message.includes('404')) {
            return new Set<string>();
        }

        throw error;
    }
}

function getAvailableFileName(normalizedName: string, existingNames: Set<string>, usedNames: Set<string>) {
    const dotIndex = normalizedName.lastIndexOf('.');
    const baseName = dotIndex >= 0 ? normalizedName.slice(0, dotIndex) : normalizedName;
    const extension = dotIndex >= 0 ? normalizedName.slice(dotIndex + 1) : '';
    let candidate = normalizedName;
    let suffix = 2;

    while (existingNames.has(candidate.toLowerCase()) || usedNames.has(candidate.toLowerCase())) {
        candidate = extension ? `${baseName}-${suffix}.${extension}` : `${baseName}-${suffix}`;
        suffix += 1;
    }

    usedNames.add(candidate.toLowerCase());
    return candidate;
}
