<script setup>
// The repository is private, so this page cannot read GitHub by itself: it sends invited people to the lists there.
defineProps({ repo: { type: Object, required: true } })
</script>

<template>
  <div class="container py-4">
    <h1>Who is working on what</h1>
    <p class="lead">Before anyone changes a part of these pages, they check it out. While it is checked out, changes to that part by other people are stopped until it is handed back.</p>
    <p>The project is private: you need a GitHub account and an invitation to see these lists.</p>
    <ul>
      <li><a :href="`https://github.com/${repo.owner}/${repo.name}/issues?q=is%3Aopen+label%3Acheck-out`" target="_blank" rel="noopener">Checked out now</a></li>
      <li><a :href="`https://github.com/${repo.owner}/${repo.name}/pulls`" target="_blank" rel="noopener">Changes waiting for approval</a></li>
      <li><a :href="`https://github.com/${repo.owner}/${repo.name}/blob/main/docs/WORKING-TOGETHER.md`" target="_blank" rel="noopener">How to take part</a></li>
    </ul>
  </div>
</template>
