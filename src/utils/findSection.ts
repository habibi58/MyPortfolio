const RETRY_AFTER = 50;

/** The lower sections are built just after the loading intro, so a quick visitor can ask for one that isn't there yet. */
export const findSection = async (id: string) => {
  for (;;) {
    const section = document.getElementById(id);
    if (section) return section;
    await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER));
  }
};
