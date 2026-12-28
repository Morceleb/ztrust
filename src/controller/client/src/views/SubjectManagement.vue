<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { apiClient } from '@/api/axios.js'
import { listOrdinaryRoles } from '@/api/roleGroup.js'
import { subjectTypes, subjectInfo, permissionText, ordinaryIds, savePayload } from '../utils/subject.js'

const props = defineProps({ kind: { type: String, required: true } })
const type = subjectTypes[props.kind]
const base = '/policy/admin/' + props.kind
const rows = ref([])
const roles = ref([])
const identities = ref([])
const search = ref('')
const loading = ref(false)
const catalogLoaded = ref(false)
const error = ref('')
const dialog = ref(null)
const mode = ref('')
const form = ref({})
const saving = ref(false)
const message = ref('')
const selected = computed(() => identities.value.find(i => i.code === form.value.businessIdentity))
const filtered = computed(() => rows.value.filter(r => r.name?.includes(search.value.trim())))
const detail = computed(() => mode.value === '详情')

function businessRole(row) {
  const id = row.businessRoleGroupId
  if (id == null) return '—'
  const role = identities.value.find(item => String(item.roleId) === String(id))
  return role?.roleName ? role.roleName + ' (#' + id + ')' : '角色组 #' + id
}

async function load() {
  loading.value = true
  error.value = ''
  identities.value = []
  roles.value = []
  catalogLoaded.value = false
  try {
    const [list, catalog] = await Promise.allSettled([apiClient.get(base + '/list'), listOrdinaryRoles()])
    if (catalog.status === 'fulfilled') {
      identities.value = catalog.value.identities
      if (!identities.value.length) error.value = "暂无业务身份，请先在角色组管理中创建。"
      roles.value = catalog.value.roles
      catalogLoaded.value = true
    } else error.value = '业务身份或角色加载失败，暂时无法新建和编辑。'
    const data = list.value?.data
    if (data?.code !== 200 || data.success === false || !Array.isArray(data.data)) throw new Error()
    rows.value = data.data.map(row => ({
      id: row.id, name: row.name, info: subjectInfo(row, identities.value), businessRole: businessRole(row)
    }))
  } catch {
    rows.value = []
    error.value = '主体列表加载失败。'
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function open(action, id) {
  message.value = ''
  if (action === '新建') {
    form.value = { name: '', key: '', secret: '', toolType: '', description: '', status: 1, roleGroupIds: [] }
  } else {
    loading.value = true
    try {
      const { data } = await apiClient.get(base + '/get/' + id)
      const row = data.data?.[type.entity]
      const ids = data.data?.roleGroupIds
      if (data.code !== 200 || data.success === false || String(row?.id) !== String(id) || !Array.isArray(ids)) throw new Error()
      if (action === '编辑' && ids.some(i => !roles.value.some(r => String(r.id) === String(i)) &&
        !identities.value.some(b => String(b.roleId) === String(i)))) {
        error.value = '角色清单与主体详情不一致，已暂停编辑，请重新加载。'
        return
      }
      form.value = {
        id: row.id, name: row.name, key: row[type.key], secret: '', toolType: row.toolType,
        description: row.description, status: row.status, info: subjectInfo(row, identities.value),
        businessIdentity: row.businessIdentity,
        businessRole: businessRole(row),
        roleGroupIds: ordinaryIds(ids, roles.value, identities.value)
      }
    } catch {
      error.value = '主体详情加载失败。'
      return
    } finally {
      loading.value = false
    }
  }
  mode.value = action
  await nextTick()
  dialog.value.showModal()
}

async function save() {
  if (saving.value || detail.value || !identities.value.length) return
  message.value = ''
  let payload
  try {
    payload = savePayload(props.kind, form.value, roles.value, identities.value)
  } catch (err) {
    message.value = err.message
    return
  }
  saving.value = true
  try {
    const { data } = await apiClient.post(base + '/save', payload)
    if (data.code !== 200 || data.success === false) throw new Error()
    dialog.value.close()
    await load()
  } catch {
    message.value = '保存失败，请核对主体标识、凭据和角色后重试。'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="subjects">
    <div class="toolbar">
      <input v-model="search" type="search" :placeholder="'搜索' + type.title + '名称…'" />
      <button class="primary" :disabled="loading || !identities.length" @click="open('新建')">＋ 新建{{ type.title }}</button>
    </div>
    <p v-if="error" role="alert">{{ error }} <button :disabled="loading" @click="load">重新加载</button></p>
    <div class="scroll">
      <table>
        <thead><tr><th>名称</th><th>业务身份</th><th>初始信任分</th><th>业务角色组</th><th>当前动态信任分</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="row in filtered" :key="row.id">
            <td>{{ row.name }}</td><td>{{ row.info.name }}</td><td>{{ row.info.initial }}</td><td>{{ row.businessRole }}</td><td>{{ row.info.current === '—' ? '暂无实时评分' : row.info.current }}</td>
            <td>
              <button :disabled="loading" @click="open('详情', row.id)">详情</button>
              <button :disabled="loading || !catalogLoaded" @click="open('编辑', row.id)">编辑</button>
            </td>
          </tr>
          <tr v-if="!filtered.length"><td colspan="6" class="empty">{{ loading ? '正在加载…' : '暂无数据' }}</td></tr>
        </tbody>
      </table>
    </div>
    <dialog ref="dialog" aria-labelledby="subject-title" @close="form = {}; mode = ''" @cancel="saving && $event.preventDefault()">
      <form v-if="mode" @submit.prevent="save">
        <h3 id="subject-title">{{ detail ? type.title + mode : mode + type.title }}</h3>
        <label>名称<input v-model="form.name" required :readonly="detail" /></label>
        <label>{{ type.title }}标识<input v-model="form.key" autocomplete="off" required :readonly="detail" /></label>
        <label v-if="kind === 'software-tools'">工具类型<input v-model="form.toolType" :readonly="detail" /></label>
        <label v-if="!detail">{{ kind === 'api-clients' ? '客户端密钥' : '工具令牌' }}
          <input v-model="form.secret" type="password" autocomplete="new-password" :required="mode === '新建'"
            :placeholder="mode === '编辑' ? '留空保留原凭据' : '请输入凭据'" />
        </label>
        <fieldset v-if="mode === '新建'">
          <legend>业务身份（必选）</legend>
          <div class="choices">
            <label v-for="item in identities" :key="item.code">
              <input v-model="form.businessIdentity" type="radio" name="identity" required :value="item.code" />{{ item.name }}（{{ item.code }}）
            </label>
          </div>
        </fieldset>
        <div v-else class="summary">
          业务身份 <strong>{{ form.info.name }}</strong>
          <div>业务角色组 {{ form.businessRole }}</div>
          初始信任分 <strong>{{ form.info.initial }}</strong>
          当前动态信任分 <strong>{{ form.info.current === '—' ? '暂无实时评分' : form.info.current }}</strong>
        </div>
          <div v-if="selected" class="summary">
            <template v-if="mode === '新建'">初始信任分 <strong>{{ selected.score }}</strong></template>
            <div>基础资源权限</div>
            <ul v-if="Array.isArray(selected.permissions) && selected.permissions.length">
              <li v-for="(item, i) in selected.permissions" :key="i">{{ permissionText(item) }}</li>
            </ul>
            <span v-else-if="typeof selected.permissions === 'string'">{{ selected.permissions }}</span>
            <span v-else>{{ Array.isArray(selected.permissions) ? '暂无基础权限' : '权限详情暂不可用' }}</span>
          </div>
        <fieldset>
          <legend>普通附加角色</legend>
          <div class="choices">
            <template v-for="role in roles" :key="role.id">
              <label v-if="!detail"><input v-model="form.roleGroupIds" type="checkbox" :value="role.id" />{{ role.name }}</label>
              <span v-else-if="form.roleGroupIds.includes(role.id)">{{ role.name }}</span>
            </template>
            <span v-if="!catalogLoaded">角色信息暂不可用</span>
            <span v-else-if="detail ? !form.roleGroupIds.length : !roles.length">暂无普通附加角色</span>
          </div>
        </fieldset>
        <label>描述<textarea v-model="form.description" :readonly="detail" /></label>
        <p v-if="message" role="alert">{{ message }}</p>
        <footer>
          <button type="button" :disabled="saving" @click="dialog.close()">{{ detail ? '关闭' : '取消' }}</button>
          <button v-if="!detail" class="primary" :disabled="saving">{{ saving ? '保存中…' : '保存' }}</button>
        </footer>
      </form>
    </dialog>
  </section>
</template>

<style scoped>
.subjects, dialog { padding:24px; background:white; border:0; border-radius:12px; box-shadow:0 2px 12px #0000000d; color:#606266; font-size:14px }
.toolbar, footer, .choices { display:flex; align-items:center; gap:12px; flex-wrap:wrap }
.toolbar { justify-content:space-between; margin-bottom:20px }
.scroll { overflow-x:auto }
table { border-collapse:collapse; width:100%; text-align:left }
td, th { padding:14px 12px; border-bottom:1px solid #ebeef5; overflow-wrap:anywhere }
th, td:last-child { white-space:nowrap }
th, input[type=search] { background:#f5f7fa }
.empty { text-align:center; color:#909399 }
button { color:#287dd3; background:white; cursor:pointer; border:0; padding:6px }
button:disabled { opacity:.5; cursor:not-allowed }
.primary, footer button { padding:10px 18px; border-radius:6px; border:1px solid #dcdfe6 }
button.primary { background:#409eff; border-color:#409eff; color:white }
dialog { width:min(540px,85vw); max-height:85vh; margin:auto; overflow:auto }
dialog::backdrop { background:#0006 }
form, form > label { display:grid; gap:8px }
form { gap:16px }
h3 { color:#303133; margin:0 }
input:not([type=radio],[type=checkbox]), textarea { min-width:0; border:1px solid #dcdfe6; padding:10px; border-radius:6px; font:inherit; color:inherit }
fieldset { border:0; padding:0; min-width:0; margin:0 }
legend { margin-bottom:8px }
.choices label { display:flex; gap:5px; align-items:center; cursor:pointer }
.summary { background:#f0f7ff; line-height:1.9; padding:12px; border-radius:6px; overflow-wrap:anywhere }
fieldset .summary { margin-top:12px }
strong { color:#246ab3; margin-right:12px }
ul { padding-left:20px; margin:0 }
footer { justify-content:flex-end }
[role=alert] { color:#bc3939 }
</style>
