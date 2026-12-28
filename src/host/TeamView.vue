<script setup>
// The lists live on GitHub: the page only links to them.
defineProps({ repo: { type: Object, required: true } })
</script>

<template>
  <div class="container py-4">
    <h1>Who is working on what</h1>
    <p class="lead">Before anyone changes a part of these pages, they check it out. While it is checked out, changes to that part by other people are stopped until it is handed back.</p>
    <p>The lists are on GitHub and anyone can read them. To take part you need a GitHub account and an invitation.</p>
    <ul>
      <li><a :href="`https://github.com/${repo.owner}/${repo.name}/issues?q=is%3Aopen+label%3Acheck-out`" target="_blank" rel="noopener">Checked out now</a></li>
      <li><a :href="`https://github.com/${repo.owner}/${repo.name}/pulls`" target="_blank" rel="noopener">Changes waiting for approval</a></li>
      <li><a :href="`https://github.com/${repo.owner}/${repo.name}/blob/main/docs/WORKING-TOGETHER.md`" target="_blank" rel="noopener">How to take part</a></li>
    </ul>
  </div>
</template>
