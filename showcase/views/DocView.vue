<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useHead } from '@unhead/vue';
import { renderMarkdown } from '../utils/markdown';

const docs = import.meta.glob('../../docs/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const route = useRoute();

const name = computed(() => {
  const param = route.params.name;
  return Array.isArray(param) ? param[0] : (param ?? '');
});

const raw = computed(() => docs[`../../docs/${name.value}.md`] ?? '');
const html = computed(() => (raw.value ? renderMarkdown(raw.value) : ''));

useHead({
  title: () =>
    name.value ? `${name.value} · Docs · Rulable` : 'Docs · Rulable',
});
</script>

<template>
  <article v-if="html" class="prose" v-html="html"></article>
  <p v-else>Document not found.</p>
</template>
