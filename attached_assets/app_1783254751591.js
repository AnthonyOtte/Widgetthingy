  // Toggle interactions (visual only)
  document.querySelectorAll('.toggle').forEach(t => {
    t.addEventListener('click', e => {
      e.stopPropagation();
      t.classList.toggle('on');
    });
  });
  // Type picker in modal
  document.querySelectorAll('.modal .type').forEach(t => {
    t.addEventListener('click', () => {
      t.parentElement.querySelectorAll('.type').forEach(x => x.classList.remove('selected'));
      t.classList.add('selected');
    });
  });
  // Choice cards
  document.querySelectorAll('.card').forEach(card => {
    const choices = card.querySelectorAll('.choice');
    choices.forEach(c => c.addEventListener('click', () => {
      choices.forEach(x => x.classList.remove('selected'));
      c.classList.add('selected');
    }));
  });
  // Copy buttons feedback
  document.querySelectorAll('.embed-code .copy').forEach(c => {
    c.addEventListener('click', e => {
      e.stopPropagation();
      const original = c.textContent;
      c.textContent = 'Copied ✓';
      setTimeout(() => c.textContent = original, 1200);
    });
  });
</script>

