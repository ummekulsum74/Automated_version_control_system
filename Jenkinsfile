
pipeline {
    agent any

    stages {

        stage('Checkout') {
            steps {
                checkout scm
                echo 'Code retrieved from GitHub'
            }
        }

        stage('Build') {
            steps {
                echo 'Building application'
                sh 'test -f server.js'
                sh 'test -f package.json'
            }
        }

       stage('Test') {
    steps {
        echo 'Running automated application test'
        sh 'node test.js'
    }
}

        stage('Docker Build') {
            steps {
                echo 'Building Docker image'
                sh 'docker build -t automated-version-control .'
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deploying application'

                sh 'docker rm -f devops-app || true'

                sh 'docker run -d --name devops-app --network devops-network -p 3001:3000 automated-version-control'
            }
        }
    }

    post {
        success {
            echo 'PIPELINE EXECUTED SUCCESSFULLY!'
        }

        failure {
            echo 'PIPELINE FAILED!'
        }
    }
}
