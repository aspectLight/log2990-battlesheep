describe('InfoRendererService', () => {
    // Original setTimeout implementation
    const orgSetTimeout = window.setTimeout;
    // Constants for test values
    const TEST_TIMEOUT_ID = 123;
    const TEST_TIMEOUT_MS = 100;

    beforeAll(() => {
        // Mock setTimeout before any tests run
        spyOn(window, 'setTimeout').and.returnValue(TEST_TIMEOUT_ID as any);
    });

    afterAll(() => {
        // Restore setTimeout after all tests complete
        (window.setTimeout as any) = orgSetTimeout;
    });

    it('should verify setTimeout mock works', () => {
        // Call setTimeout and verify it returns our mock value
        const id = window.setTimeout(() => {
            /* intentionally empty for test */
        }, TEST_TIMEOUT_MS);
        expect(id).toBe(TEST_TIMEOUT_ID);
    });
});
