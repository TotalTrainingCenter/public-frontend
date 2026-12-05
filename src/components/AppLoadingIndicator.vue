<script setup lang="ts">
const bufferValue = ref(20)
const progressValue = ref(10)
const isFallbackState = ref(false)
const interval = ref<ReturnType<typeof setInterval>>()
const showProgress = ref(false)

// 값이 바뀔 때마다 startBuffer() 를 다시 부르던 것을 뺐다. 로딩이 끝나 progressValue 가 0 으로 돌아가도
// 감시가 인터벌을 다시 걸어, 막대가 숨은 채 800ms 인터벌이 앱을 닫을 때까지 돌았다.
watch([progressValue, isFallbackState], () => {
  if (progressValue.value > 80 && isFallbackState.value)
    progressValue.value = 82
})

function stopBuffer() {
  clearInterval(interval.value)
  interval.value = undefined
}

function startBuffer() {
  stopBuffer()
  interval.value = setInterval(() => {
    progressValue.value += Math.random() * (15 - 5) + 5
    bufferValue.value += Math.random() * (15 - 5) + 6
  }, 800)
}

const fallbackHandle = () => {
  showProgress.value = true
  progressValue.value = 10
  isFallbackState.value = true
  startBuffer()
}

const resolveHandle = () => {
  isFallbackState.value = false
  progressValue.value = 100

  stopBuffer()
  setTimeout(() => {
    progressValue.value = 0
    bufferValue.value = 20
    showProgress.value = false
  }, 300)
}

onBeforeUnmount(stopBuffer)

defineExpose({
  fallbackHandle,
  resolveHandle,
})
</script>

<template>
  <!-- loading state via #fallback slot -->
  <div
    v-if="showProgress"
    class="position-fixed"
    style="z-index: 9999; inset-block-start: 0; inset-inline: 0 0;"
  >
    <VProgressLinear
      v-model="progressValue"
      :buffer-value="bufferValue"
      color="primary"
      height="2"
      bg-color="background"
    />
  </div>
</template>
