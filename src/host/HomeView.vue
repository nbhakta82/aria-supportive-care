<script setup>
import { RouterLink } from 'vue-router'
import { TOPICS } from '../supportive/content.js'

const choices = [
  { to: '/care-book/supportive-care', icon: 'fa-hand-holding-heart', title: 'Supportive care landing page', text: 'The section of the Care Book: browse topics, see it by cancer, tools and resources.' },
  ...TOPICS.map((t) => ({ to: `/care-book/supportive-care/topics/${t.slug}`, icon: t.stage === 'pathway' ? 'fa-project-diagram' : 'fa-file-alt', title: `${t.name}: ${t.stage === 'pathway' ? 'the new pathway' : 'text pages'}`, text: `Built from CPR version ${t.info.version} (${t.info.updated}).` })),
  { to: '/care-book/supportive-care/by-cancer', icon: 'fa-ribbon', title: 'Supportive care by cancer', text: 'What each disease guideline says, and where it belongs.' },
  { to: '/review', icon: 'fa-check-double', title: 'Questions for experts', text: 'Clinical questions that wait for your answer.' },
  { to: '/left-out', icon: 'fa-list-ul', title: 'What the drawings leave out', text: 'For expert review: what a pathway drawing does not say and could harm a child. A list to read, not a form.' },
  { to: '/team', icon: 'fa-users', title: 'Who is working', text: 'The people building and checking these pages.' }
]
</script>

<template>
  <div class="container py-4">
    <h1>Supportive care in the ARIA Guide: a prototype</h1>
    <p class="lead">
      These pages show how new supportive care guidance would look in the ARIA Guide, so that clinicians can try it and say
      what should change. The menus and page frame around them are a stand-in, not the real ARIA Guide.
      <strong>Do not use it to care for patients.</strong>
    </p>
    <ul class="home-choices">
      <li v-for="choice in choices" :key="choice.to" class="card">
        <span class="home-choices__icon" aria-hidden="true"><i class="fas" :class="choice.icon"></i></span>
        <h2><RouterLink class="stretched-link" :to="choice.to">{{ choice.title }}</RouterLink></h2>
        <p>{{ choice.text }}</p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.home-choices { display: flex; flex-wrap: wrap; gap: 1.25rem; margin: 1.5rem 0 0; padding: 0; list-style: none; }
.home-choices .card { position: relative; flex: 1 1 20rem; padding: 1.5rem; text-align: center; border: 2px solid #e3d5e9; }
.home-choices .card:hover { background: #f8f4fa; border-color: #712d91; }
.home-choices .card:focus-within { outline: 3px solid #712d91; outline-offset: 2px; }
.home-choices__icon { margin-bottom: 0.75rem; color: #712d91; font-size: 2rem; }
.home-choices h2 { font-size: 1.2rem; font-weight: 600; }
.home-choices a { color: #491367; text-decoration: none; }
.home-choices a:focus-visible { outline: none; }
.home-choices p { margin: 0; }
</style>
