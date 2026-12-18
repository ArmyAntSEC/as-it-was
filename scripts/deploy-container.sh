#!/usr/bin/env bash
# Idempotent: find-or-create the container namespace and container by name, then deploy IMAGE.
set -euo pipefail
: "${SCW_SECRET_KEY:?}" "${SCW_PROJECT_ID:?}" "${IMAGE:?}"
REGION=${REGION:-fr-par}
NAME=${NAME:-as-it-was}
API="https://api.scaleway.com/containers/v1beta1/regions/$REGION"
scw() { curl -sfS -H "X-Auth-Token: $SCW_SECRET_KEY" -H 'content-type: application/json' "$@"; }

NS=$(scw "$API/namespaces?project_id=$SCW_PROJECT_ID&name=$NAME" | jq -r '.namespaces[0].id // empty')
if [ -z "$NS" ]; then
  NS=$(scw -XPOST "$API/namespaces" -d "{\"name\":\"$NAME\",\"project_id\":\"$SCW_PROJECT_ID\"}" | jq -r .id)
fi
until [ "$(scw "$API/namespaces/$NS" | jq -r .status)" = ready ]; do sleep 5; done

CT=$(scw "$API/containers?namespace_id=$NS&name=$NAME" | jq -r '.containers[0].id // empty')
BODY="{\"registry_image\":\"$IMAGE\",\"port\":8080,\"min_scale\":0,\"max_scale\":2,\"memory_limit\":512,\"cpu_limit\":280,\"privacy\":\"public\",\"http_option\":\"redirected\"}"
# The game's LLM key, passed as a secret env var when the GitHub secret is set.
if [ -n "${SCALEWAY_API_KEY:-}" ]; then
  BODY=$(jq -c --arg k "$SCALEWAY_API_KEY" '. + {secret_environment_variables:[{key:"SCALEWAY_API_KEY",value:$k}]}' <<<"$BODY")
fi
if [ -z "$CT" ]; then
  CT=$(scw -XPOST "$API/containers" -d "$(jq -c ". + {name:\"$NAME\",namespace_id:\"$NS\"}" <<<"$BODY")" | jq -r .id)
  scw -XPOST "$API/containers/$CT/deploy" -d '{}' >/dev/null
else
  # PATCH on a deployed container triggers the redeploy itself; a separate /deploy returns 409.
  scw -XPATCH "$API/containers/$CT" -d "$BODY" >/dev/null
fi
sleep 5

for _ in $(seq 60); do
  read -r STATUS DOMAIN < <(scw "$API/containers/$CT" | jq -r '"\(.status) \(.domain_name)"')
  [ "$STATUS" = ready ] && break
  [ "$STATUS" = error ] && { scw "$API/containers/$CT" | jq -r .error_message; exit 1; }
  sleep 10
done
echo "https://$DOMAIN"
