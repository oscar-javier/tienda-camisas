FROM nginx:alpine

RUN rm -rf /usr/share/nginx/html/*

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html login.html 404.html manifest.webmanifest robots.txt sw.js /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
COPY css/ /usr/share/nginx/html/css/
COPY integrations/ /usr/share/nginx/html/integrations/
COPY js/ /usr/share/nginx/html/js/
RUN rm -f /usr/share/nginx/html/js/qa.js

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
