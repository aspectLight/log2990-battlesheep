import { addLeadingSlash } from './route.util';

describe('addLeadingSlash', () => {
    it('should return the same path if it already starts with a slash', () => {
        const path = '/example';
        const result = addLeadingSlash(path);
        expect(result).toBe(path);
    });

    it('should add a leading slash if the path does not start with one', () => {
        const path = 'example';
        const result = addLeadingSlash(path);
        expect(result).toBe('/example');
    });

    it('should handle an empty string', () => {
        const path = '';
        const result = addLeadingSlash(path);
        expect(result).toBe('/');
    });
});
